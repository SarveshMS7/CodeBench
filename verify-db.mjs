import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
function compose(...args){
 return execFileSync('docker',['compose',...args],{encoding:'utf8',stdio:['ignore','pipe','inherit']})
}
function mongo(js){
 return compose('exec','-T','mongodb','mongosh','--quiet','codebench','--eval',js)
}
const id=randomUUID()
const filter=JSON.stringify({_id:id})
compose('up','-d','--wait')
const check=async()=>{
 const r=await fetch('http://127.0.0.1:4100/api',{signal:AbortSignal.timeout(10000)})
 if(!r.ok|| (await r.json())._id!=='workspace')throw Error('Workspace API check failed')
}
await check()
mongo('db.persistence_checks.insertOne('+filter+')')
console.log('Recreating both containers. Your workspace volume is preserved.')
compose('up','-d','--force-recreate','--wait')
await check()
if(mongo('print(db.persistence_checks.countDocuments('+filter+'))').trim()!=='1')throw Error('Persistence check failed')
mongo('db.persistence_checks.deleteOne('+filter+')')
console.log('PASS: API reachable and MongoDB marker survived container recreation.')
