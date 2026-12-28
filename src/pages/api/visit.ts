import type {APIRoute} from 'astro';
import {record,authorized,report} from '../../lib/metrics';
import type {Step} from '../../lib/journey';
export const prerender=false;
function reply(status:number,data?:unknown){
 return new Response(data?JSON.stringify(data):null,{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
}
export const POST:APIRoute=async({request})=>{
 const action=request.headers.get('X-Step') as Step;
 if(action==='accepted'||Number(request.headers.get('content-length'))>0)return reply(400);
 try{return reply(await record(request,action)?204:400)}catch{return reply(503)}
};
export const GET:APIRoute=async({request})=>{
 if(!await authorized(request.headers))return reply(403);
 try{return reply(200,await report())}catch{return reply(503)}
};
