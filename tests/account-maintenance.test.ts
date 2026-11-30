import {test} from "node:test";
import assert from "node:assert/strict";
import {accountRetentionCutoffs,isExpiredAccountArtifact} from "../src/lib/account-maintenance";
const today=new Date("2026-11-30T12:00:00.000Z");
test("cleanup retention windows stay outside active account token lifetimes",()=>{
 const c=accountRetentionCutoffs(today);
 assert.equal(c.challengeExpiresBefore.toISOString(),"2026-11-23T12:00:00.000Z");
 assert.equal(c.sessionExpiresBefore.toISOString(),"2026-10-31T12:00:00.000Z");
 assert.equal(c.throttleWindowBefore.toISOString(),"2026-11-27T12:00:00.000Z");
});
test("recent sign-in challenges and sessions are not eligible for deletion",()=>{
 assert.equal(isExpiredAccountArtifact("challenge",new Date("2026-11-29"),today),false);
 assert.equal(isExpiredAccountArtifact("session",new Date("2026-11-29"),today),false);
 assert.equal(isExpiredAccountArtifact("throttle",new Date("2026-11-29"),today),false);
 assert.equal(isExpiredAccountArtifact("challenge",new Date("2026-11-20"),today),true);
 assert.equal(isExpiredAccountArtifact("session",new Date("2026-10-01"),today),true);
 assert.equal(isExpiredAccountArtifact("throttle",new Date("2026-11-25"),today),true);
});
