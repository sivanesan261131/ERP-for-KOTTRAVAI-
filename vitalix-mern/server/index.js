import express from 'express';import mongoose from 'mongoose';import cors from 'cors';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';
const KEY=process.env.JWT_SECRET,OID=mongoose.Schema.Types.ObjectId;
if(!KEY) throw new Error('JWT_SECRET environment variable is required');
if(!process.env.MONGO_URI) throw new Error('MONGO_URI environment variable is required');
await mongoose.connect(process.env.MONGO_URI,{dbName:'vitalix'});
const M=(n,s)=>mongoose.model(n,new mongoose.Schema(s,{timestamps:true})),ref=n=>({type:OID,ref:n});
const User=M('User',{role:String,name:String,phone:{type:String,unique:true},pw:String,location:String,biz:String,address:String});
const Product=M('Product',{artisan:ref('User'),name:String,cat:String,desc:String,price:Number,qty:Number,colors:[String],img:String,material:ref('Material'),per:Number});
const Order=M('Order',{code:String,customer:ref('User'),cname:String,phone:String,product:ref('Product'),artisan:ref('User'),qty:Number,color:String,address:String,expected:Date,stage:{type:Number,default:0},hist:[{s:Number,t:Date,_id:false}],review:{stars:Number,quality:Number,delivery:Number,comment:String,reply:String,date:Date}});
const Material=M('Material',{artisan:ref('User'),name:String,unit:String,qty:Number,min:Number,used:{type:Number,default:0}});
const Task=M('Task',{artisan:ref('User'),order:ref('Order'),product:ref('Product'),qty:Number,progress:{type:Number,default:0},due:Date});
const Note=M('Note',{user:ref('User'),en:String,ta:String,read:{type:Boolean,default:false}});
const ST=[['Order Placed','ஆர்டர் செய்யப்பட்டது'],['Order Accepted','ஆர்டர் ஏற்கப்பட்டது'],['Processing','செயலாக்கத்தில்'],['In Production','உற்பத்தியில்'],['Ready for Delivery','டெலிவரிக்குத் தயார்'],['Out for Delivery','டெலிவரிக்கு புறப்பட்டது'],['Delivered','டெலிவரி ஆனது'],['Completed','நிறைவு']];
const notify=(user,en,ta)=>Note.create({user,en,ta});
const app=express();
const allowedOrigins=(process.env.CLIENT_URL||'http://localhost:5173').split(',').map(x=>x.trim()).filter(Boolean);
app.get('/api/health',(q,s)=>s.json({status:'ok'}));
app.use(cors({origin:(origin,callback)=>{
  if(!origin||allowedOrigins.includes(origin)) return callback(null,true);
  return callback(new Error('Origin not allowed by CORS'));
}}),express.json({limit:'5mb'}));
const wrap=f=>(q,s,n)=>f(q,s,n).catch(e=>s.status(400).json({error:e.message}));
const auth=wrap(async(q,s,n)=>{try{q.u=jwt.verify((q.headers.authorization||'').slice(7),KEY)}catch{return s.status(401).json({error:'Login required'})}n()});
const staff=wrap(async(q,s,n)=>{if(q.u.role==='customer')throw Error('Not allowed');n()});
const mine=q=>q.u.role==='admin'?{}:{artisan:q.u.id};
const sign=u=>({token:jwt.sign({id:u.id,role:u.role},KEY,{expiresIn:'7d'}),user:{id:u.id,role:u.role,name:u.name,phone:u.phone,biz:u.biz,address:u.address}});

app.post('/api/auth/register',wrap(async(q,s)=>{const{role,name,phone,password,location,biz,address}=q.body;
 if(!['artisan','customer'].includes(role)||!/^\d{10}$/.test(phone)||!password||password.length<4)throw Error('Invalid details');
 if(await User.findOne({phone}))throw Error('Phone number already registered');
 s.json(sign(await User.create({role,name,phone,location,biz,address,pw:await bcrypt.hash(password,10)})))}));
app.post('/api/auth/login',wrap(async(q,s)=>{const u=await User.findOne({phone:q.body.phone});
 if(!u||!await bcrypt.compare(q.body.password||'',u.pw))return s.status(401).json({error:'Wrong phone number or password'});s.json(sign(u))}));
app.get('/api/track/:code',wrap(async(q,s)=>{const o=await Order.findOne({code:q.params.code.trim().toUpperCase()},'code stage hist').lean();o?s.json(o):s.status(404).json({error:'Order not found'})}));

app.get('/api/all',auth,wrap(async(q,s)=>{const a=q.u.role==='admin',c=q.u.role==='customer',sc=mine(q);
 const[products,orders,materials,tasks,notes,users]=await Promise.all([Product.find(c?{}:sc).populate('artisan','name biz').lean(),
  Order.find(c?{customer:q.u.id}:sc).sort('-createdAt').lean(),c?[]:Material.find(sc).lean(),c?[]:Task.find(sc).lean(),
  Note.find({user:q.u.id}).sort('-createdAt').limit(30).lean(),a?User.find({},'-pw').lean():[]]);
 s.json({products,orders,materials,tasks,notes,users})}));

for(const[p,Mo]of Object.entries({products:Product,materials:Material,tasks:Task})){
 app.post('/api/'+p,auth,staff,wrap(async(q,s)=>{const b={...q.body};delete b._id;if(q.u.role!=='admin'||!b.artisan)b.artisan=q.u.id;s.json(await Mo.create(b))}));
 app.put('/api/'+p+'/:id',auth,staff,wrap(async(q,s)=>{const b={...q.body};delete b._id;delete b.artisan;s.json(await Mo.findOneAndUpdate({_id:q.params.id,...mine(q)},b,{new:true}))}));
 app.delete('/api/'+p+'/:id',auth,staff,wrap(async(q,s)=>{await Mo.deleteOne({_id:q.params.id,...mine(q)});s.json({ok:1})}));}

const setStage=async(o,to)=>{const up=to>o.stage,now=new Date();o.hist=o.hist.filter(h=>h.s<to);o.hist.push({s:to,t:now});if(to===6){o.hist.push({s:7,t:now});to=7}
 o.stage=to;await o.save();
 if(to===3&&!await Task.findOne({order:o._id}))await Task.create({artisan:o.artisan,order:o._id,product:o.product,qty:o.qty,due:o.expected});
 if(up)await notify(o.customer,`Order ${o.code}: ${ST[to][0]}`,`ஆர்டர் ${o.code}: ${ST[to][1]}`)};
app.post('/api/orders',auth,wrap(async(q,s)=>{if(q.u.role!=='customer')throw Error('Customers only');const{product,qty,color,cname,phone,address}=q.body;
 const p=await Product.findById(product);if(!p)throw Error('Product not found');const now=new Date();
 const o=await Order.create({code:'ORD'+String(Date.now()).slice(-6)+(10+Math.floor(Math.random()*90)),customer:q.u.id,cname,phone,product,artisan:p.artisan,qty:Math.max(1,+qty||1),color,address,expected:new Date(+now+7*864e5),hist:[{s:0,t:now}]});
 await notify(p.artisan,`New order ${o.code} from ${cname}`,`புதிய ஆர்டர் ${o.code} — ${cname}`);s.json(o)}));
app.put('/api/orders/:id/stage',auth,staff,wrap(async(q,s)=>{const o=await Order.findOne({_id:q.params.id,...mine(q)});if(!o)throw Error('Not found');
 const to=+q.body.to;if(!(to>=0&&to<=6))throw Error('Bad stage');await setStage(o,to);s.json(o)}));
app.put('/api/orders/:id/expected',auth,staff,wrap(async(q,s)=>s.json(await Order.findOneAndUpdate({_id:q.params.id,...mine(q)},{expected:q.body.expected},{new:true}))));
app.post('/api/orders/:id/review',auth,wrap(async(q,s)=>{const o=await Order.findOne({_id:q.params.id,customer:q.u.id});if(!o||o.stage<6||o.review?.stars)throw Error('Not allowed');
 const{stars,quality,delivery,comment}=q.body;o.review={stars,quality,delivery,comment,reply:'',date:new Date()};await o.save();
 await notify(o.artisan,`New ${stars}-star review for order ${o.code}`,`ஆர்டர் ${o.code}க்கு ${stars}-நட்சத்திர மதிப்புரை`);s.json(o)}));
app.post('/api/orders/:id/reply',auth,staff,wrap(async(q,s)=>{const o=await Order.findOne({_id:q.params.id,...mine(q)});if(!o?.review?.stars)throw Error('No review');
 o.review.reply=q.body.reply;await o.save();await notify(o.customer,`The artisan replied to your review of ${o.code}`,`${o.code} மதிப்புரைக்கு கைவினைஞர் பதிலளித்தார்`);s.json(o)}));

app.put('/api/tasks/:id/progress',auth,staff,wrap(async(q,s)=>{const t=await Task.findOne({_id:q.params.id,...mine(q)});if(!t)throw Error('Not found');
 const was=t.progress;t.progress=Math.min(100,Math.max(0,+q.body.progress));await t.save();
 if(t.progress===100&&was<100){const p=await Product.findById(t.product);
  if(p){if(p.material&&p.per)await Material.updateOne({_id:p.material},{$inc:{qty:-p.per*t.qty,used:p.per*t.qty}});if(!t.order){p.qty+=t.qty;await p.save()}}
  const o=t.order&&await Order.findById(t.order);if(o?.stage===3)await setStage(o,4)}
 s.json(t)}));

app.post('/api/notes/read',auth,wrap(async(q,s)=>{await Note.updateMany({user:q.u.id},{read:true});s.json({ok:1})}));
app.delete('/api/users/:id',auth,wrap(async(q,s)=>{if(q.u.role!=='admin'||q.params.id===q.u.id)throw Error('Not allowed');await User.deleteOne({_id:q.params.id});s.json({ok:1})}));
app.get('/api/insights',auth,staff,wrap(async(q,s)=>{const r=await fetch((process.env.PY_URL||'http://127.0.0.1:8000')+'/insights'+(q.u.role==='artisan'?'?artisan='+q.u.id:''),{headers:{'x-api-key':process.env.ANALYTICS_API_KEY||''}});s.json(await r.json())}));
app.listen(process.env.PORT||5000,()=>console.log('Vitalix API on :'+(process.env.PORT||5000)));
