import {db} from "./db";
import {requireIsolatedPreviewDatabase} from "./preview-database-guard";

const DAY=24*60*60*1000;
export function accountRetentionCutoffs(now=new Date()){
 return {
  challengeExpiresBefore:new Date(now.getTime()-7*DAY),
  sessionExpiresBefore:new Date(now.getTime()-30*DAY),
  sessionRevokedBefore:new Date(now.getTime()-30*DAY),
  throttleWindowBefore:new Date(now.getTime()-3*DAY)
 };
}
export function isExpiredAccountArtifact(kind:"challenge"|"session"|"throttle",timestamp:Date,now=new Date()){
 const c=accountRetentionCutoffs(now);
 return kind==="challenge"?timestamp<c.challengeExpiresBefore:
  kind==="session"?timestamp<c.sessionExpiresBefore:timestamp<c.throttleWindowBefore;
}
export type AccountMaintenanceSummary={challenges:number;sessions:number;throttleCounters:number};
/**
 * Called only by the authorized internal cron, after notification delivery.
 * Deletes bounded batches of irreversibly expired auth artifacts.
 * Keeps all active sessions, 7 days of expired challenges, and 3 days of
 * security throttle counters. Does NOT touch orders, customers, stock or
 * notification audit history. Keep the batch size modest on serverless.
 */
export async function pruneExpiredAccountArtifacts(now=new Date(),batchSize=200):Promise<AccountMaintenanceSummary>{
 await requireIsolatedPreviewDatabase();
 if(!Number.isSafeInteger(batchSize)||batchSize<1||batchSize>500)
  throw new Error("Invalid maintenance batch limit");
 const cutoffs=accountRetentionCutoffs(now);
 const [challenges,sessions,counters]=await Promise.all([
  db.customerLoginChallenge.findMany({
   where:{expiresAt:{lt:cutoffs.challengeExpiresBefore}},
   select:{id:true},take:batchSize,orderBy:{expiresAt:"asc"}
  }),
  db.customerSession.findMany({
   where:{OR:[
    {expiresAt:{lt:cutoffs.sessionExpiresBefore}},
    {revokedAt:{lt:cutoffs.sessionRevokedBefore}}
   ]},
   select:{id:true},take:batchSize,orderBy:{createdAt:"asc"}
  }),
  db.adminLoginAttempt.findMany({
   where:{windowStart:{lt:cutoffs.throttleWindowBefore}},
   select:{key:true},take:batchSize,orderBy:{windowStart:"asc"}
  })
 ]);
 // Repeat the exact safety predicates when deleting: a request could update
 // a throttle row while the candidates are being read.
 const [c,s,t]=await Promise.all([
  challenges.length?db.customerLoginChallenge.deleteMany({where:{
   id:{in:challenges.map(x=>x.id)},expiresAt:{lt:cutoffs.challengeExpiresBefore}
  }}):Promise.resolve({count:0}),
  sessions.length?db.customerSession.deleteMany({where:{
   id:{in:sessions.map(x=>x.id)},OR:[
    {expiresAt:{lt:cutoffs.sessionExpiresBefore}},
    {revokedAt:{lt:cutoffs.sessionRevokedBefore}}
   ]
  }}):Promise.resolve({count:0}),
  counters.length?db.adminLoginAttempt.deleteMany({where:{
   key:{in:counters.map(x=>x.key)},windowStart:{lt:cutoffs.throttleWindowBefore}
  }}):Promise.resolve({count:0})
 ]);
 return {challenges:c.count,sessions:s.count,throttleCounters:t.count};
}
