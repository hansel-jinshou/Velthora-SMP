import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pg from 'pg';
import crypto from 'node:crypto';

const { Pool } = pg;
const required = ['DATABASE_URL', 'ADMIN_TOKEN', 'ADDON_TOKEN', 'SERVER_ID'];
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false });
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (process.env.WEB_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean), methods: ['GET','POST','PUT'], allowedHeaders: ['Content-Type','Authorization','X-Addon-Key','X-Server-Id'] }));
app.use(express.json({ limit: '256kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false }));
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const adminOnly = (req,res,next) => { const token = (req.get('authorization') || '').replace(/^Bearer\s+/i,''); if (!safeEqual(token, process.env.ADMIN_TOKEN)) return res.status(401).json({ error:'Administrator authorization required.' }); next(); };
const addonOnly = (req,res,next) => { if (!safeEqual(req.get('x-addon-key') || '', process.env.ADDON_TOKEN) || req.get('x-server-id') !== process.env.SERVER_ID) return res.status(401).json({ error:'Invalid server connector credentials.' }); next(); };
function safeEqual(a,b) { const x=Buffer.from(String(a)); const y=Buffer.from(String(b)); return x.length===y.length && crypto.timingSafeEqual(x,y); }
const number = value => Number(value || 0);

app.get('/health', (_req,res) => res.json({ ok:true, service:'velthora-api' }));
app.get('/api/server/status', asyncRoute(async (_req,res) => { const q=await pool.query(`SELECT players_online, synced_at FROM addon_syncs WHERE server_id=$1 ORDER BY synced_at DESC LIMIT 1`,[process.env.SERVER_ID]); const last=q.rows[0]; const fresh=last && Date.now()-new Date(last.synced_at).getTime()<90_000; res.json({ online:Boolean(fresh), playersOnline:fresh?number(last.players_online):0, lastSync:last?.synced_at || null }); }));
app.get('/api/leaderboards', asyncRoute(async (req,res) => { const type=String(req.query.type||'balance'); const limit=Math.min(100,Math.max(1,Number(req.query.limit)||50)); const columns={balance:'balance',playtime:'playtime_minutes',kills:'kills',jobs:'jobs_earned'}; if(!columns[type]) return res.status(400).json({error:'Unsupported leaderboard category.'}); const col=columns[type]; const q=await pool.query(`SELECT name AS "playerName", ${col} AS value FROM players ORDER BY ${col} DESC, name ASC LIMIT $1`,[limit]); res.json({entries:q.rows.map((r,i)=>({...r,rank:i+1,value:number(r.value)}))}); }));
app.get('/api/players', asyncRoute(async (req,res) => { const limit=Math.min(200,Math.max(1,Number(req.query.limit)||100)); const q=await pool.query('SELECT name, balance, playtime_minutes AS "playtimeMinutes", kills, online, last_seen AS "lastSeen" FROM players ORDER BY online DESC, name ASC LIMIT $1',[limit]); res.json({players:q.rows.map((r,i)=>({...r,rank:i+1,balance:number(r.balance)}))}); }));
app.get('/api/players/:name', asyncRoute(async (req,res) => { const q=await pool.query('SELECT name,balance,playtime_minutes AS "playtimeMinutes",kills,jobs_earned AS "jobsEarned",online,last_seen AS "lastSeen" FROM players WHERE LOWER(name)=LOWER($1)',[req.params.name]); if(!q.rowCount)return res.status(404).json({error:'Player not found.'}); res.json(q.rows[0]); }));
app.get('/api/shop/items', asyncRoute(async (_req,res) => { const q=await pool.query('SELECT id,name,item_type AS "itemType",category,buy_price AS "buyPrice",sell_price AS "sellPrice",symbol FROM shop_items WHERE active=TRUE ORDER BY category,name'); res.json({items:q.rows.map(r=>({...r,buyPrice:number(r.buyPrice)}))}); }));
app.get('/api/auctions', asyncRoute(async (req,res) => { const status=['active','sold','cancelled','all'].includes(req.query.status)?req.query.status:'active'; const q=await pool.query(`SELECT item_name AS "itemName",seller_name AS "sellerName",quantity,price,created_at AS "createdAt" FROM auctions WHERE ($1='all' OR status=$1) ORDER BY created_at DESC LIMIT 100`,[status]); res.json({listings:q.rows.map(r=>({...r,price:number(r.price)}))}); }));
app.get('/api/guilds', asyncRoute(async (req,res) => { const limit=Math.min(100,Math.max(1,Number(req.query.limit)||100)); const q=await pool.query('SELECT name,leader_name AS "leaderName",member_count AS "memberCount",wealth FROM guilds ORDER BY wealth DESC LIMIT $1',[limit]); res.json({guilds:q.rows.map(r=>({...r,wealth:number(r.wealth)}))}); }));
app.get('/api/stats', asyncRoute(async (_req,res) => { const [p,a]=await Promise.all([pool.query('SELECT COUNT(*)::int AS players, COUNT(*) FILTER (WHERE online)::int AS online, COALESCE(SUM(balance),0) AS balance FROM players'),pool.query("SELECT COUNT(*)::int AS count FROM auctions WHERE status='active'")]); res.json({registeredPlayers:p.rows[0].players,playersOnline:p.rows[0].online,totalBalance:number(p.rows[0].balance),activeAuctions:a.rows[0].count}); }));
app.get('/api/notices', asyncRoute(async (_req,res)=>{const q=await pool.query('SELECT title,body,created_at AS "createdAt" FROM notices WHERE active=TRUE ORDER BY created_at DESC LIMIT 10');res.json({notices:q.rows});}));

// Called only by the dedicated-server behavior pack. All values are read from server scoreboards.
app.post('/api/addon/sync', addonOnly, asyncRoute(async (req,res) => {
  const { serverId, players } = req.body || {};
  if (serverId !== process.env.SERVER_ID || !Array.isArray(players) || players.length>200) return res.status(400).json({error:'Invalid sync payload.'});
  const client=await pool.connect();
  try { await client.query('BEGIN'); await client.query('UPDATE players SET online=FALSE');
    for (const p of players) {
      if (!p || typeof p.xuid!=='string' || typeof p.name!=='string' || p.name.length>32 || p.xuid.length>80) continue;
      const balance=Math.max(0,number(p.balance)), playtime=Math.max(0,Math.floor(number(p.playtimeMinutes))), kills=Math.max(0,Math.floor(number(p.kills))), jobs=Math.max(0,number(p.jobsEarned));
      await client.query(`INSERT INTO players(xuid,name,balance,playtime_minutes,kills,jobs_earned,online,last_seen,updated_at) VALUES($1,$2,$3,$4,$5,$6,TRUE,NOW(),NOW()) ON CONFLICT(xuid) DO UPDATE SET name=EXCLUDED.name,balance=EXCLUDED.balance,playtime_minutes=EXCLUDED.playtime_minutes,kills=EXCLUDED.kills,jobs_earned=EXCLUDED.jobs_earned,online=TRUE,last_seen=NOW(),updated_at=NOW()`,[p.xuid,p.name,balance,playtime,kills,jobs]);
    }
    await client.query('INSERT INTO addon_syncs(server_id,players_online) VALUES($1,$2)',[serverId,players.length]); await client.query('COMMIT'); res.json({ok:true,received:players.length});
  } catch(error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}));
app.get('/api/admin/me',adminOnly,(_req,res)=>res.json({ok:true,role:'admin'}));
app.put('/api/admin/config',adminOnly,asyncRoute(async(req,res)=>{const name=String(req.body.serverName||'').trim().slice(0,48);if(!name)return res.status(400).json({error:'Server name is required.'});const q=await pool.query('UPDATE server_config SET server_name=$1,maintenance=$2 WHERE id=1 RETURNING server_name AS "serverName",maintenance',[name,Boolean(req.body.maintenance)]);res.json(q.rows[0]);}));
app.post('/api/admin/shop/items',adminOnly,asyncRoute(async(req,res)=>{
  const name=String(req.body.name||'').trim().slice(0,80);
  const itemType=String(req.body.itemType||'').trim().toLowerCase();
  const category=String(req.body.category||'general').trim().slice(0,40);
  const buyPrice=Number(req.body.buyPrice), sellPrice=Number(req.body.sellPrice);
  const validItemType=/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(itemType);
  if(!name||!category||!validItemType||!Number.isFinite(buyPrice)||buyPrice<0||!Number.isFinite(sellPrice)||sellPrice<0)
    return res.status(400).json({error:'Enter a valid name, Minecraft item ID (example: minecraft:diamond), category, and non-negative buy and sell prices.'});
  const q=await pool.query(`INSERT INTO shop_items(name,item_type,category,buy_price,sell_price) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(name) DO UPDATE SET item_type=EXCLUDED.item_type,category=EXCLUDED.category,buy_price=EXCLUDED.buy_price,sell_price=EXCLUDED.sell_price,active=TRUE,updated_at=NOW()
    RETURNING id,name,item_type AS "itemType",category,buy_price AS "buyPrice",sell_price AS "sellPrice"`,[name,itemType,category,buyPrice,sellPrice]);
  res.json(q.rows[0]);
}));
app.post('/api/admin/notices',adminOnly,asyncRoute(async(req,res)=>{const title=String(req.body.title||'').trim().slice(0,80),body=String(req.body.body||'').trim().slice(0,1000);if(!title||!body)return res.status(400).json({error:'Notice title and message are required.'});const q=await pool.query('INSERT INTO notices(title,body) VALUES($1,$2) RETURNING id,title,body,created_at AS "createdAt"',[title,body]);res.status(201).json(q.rows[0]);}));
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:'Internal server error.'});});
const port=Number(process.env.PORT)||3000;
app.listen(port,()=>console.log(`Velthora API listening on ${port}`));
