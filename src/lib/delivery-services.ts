/** Delivery channels are independent. Old codes remain readable but not advertised. */
export const deliveryServices=["DOOR_TO_DOOR","LOCKER_TO_LOCKER","LOCAL","NATIONAL"] as const;
export type DeliveryService=(typeof deliveryServices)[number];
export function parseDeliveryService(value:unknown):DeliveryService{
 if(typeof value==="string"&&(deliveryServices as readonly string[]).includes(value))return value as DeliveryService;
 throw new Error("Choose a valid delivery service");
}
export function deliveryServiceLabel(value:string){
 switch(value){
  case "DOOR_TO_DOOR":return "Door-to-door courier";
  case "LOCKER_TO_LOCKER":return "Locker-to-locker collection";
  case "LOCAL":return "Legacy local store delivery";
  case "NATIONAL":return "Legacy national courier";
  case "STANDARD":return "Legacy standard delivery";
  default:return "Unrecognized delivery method";
 }
}
export function isNewDeliveryMethod(service:string):service is "DOOR_TO_DOOR"|"LOCKER_TO_LOCKER"{
 return service==="DOOR_TO_DOOR"||service==="LOCKER_TO_LOCKER";
}
