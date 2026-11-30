import {test} from "node:test";
import assert from "node:assert/strict";
import {deliveryServices,deliveryServiceLabel,isNewDeliveryMethod,parseDeliveryService} from "../src/lib/delivery-services";
test("door and locker methods stay independent and retain old historical codes",()=>{
 assert.equal(parseDeliveryService("DOOR_TO_DOOR"),"DOOR_TO_DOOR");
 assert.equal(parseDeliveryService("LOCKER_TO_LOCKER"),"LOCKER_TO_LOCKER");
 assert.equal(parseDeliveryService("NATIONAL"),"NATIONAL");
 assert.equal(parseDeliveryService("LOCAL"),"LOCAL");
 assert.ok(deliveryServices.includes("LOCKER_TO_LOCKER"));
 assert.match(deliveryServiceLabel("DOOR_TO_DOOR"),/Door-to-door/);
 assert.match(deliveryServiceLabel("LOCKER_TO_LOCKER"),/Locker-to-locker/);
 assert.equal(isNewDeliveryMethod("STANDARD"),false);
 assert.throws(()=>parseDeliveryService("PICKUP_FAKE"),/valid/);
});
