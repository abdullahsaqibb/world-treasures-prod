import {db} from "@/lib/db";
import {NextResponse} from "next/server";
import {parseDeliveryService,deliveryServiceLabel,isNewDeliveryMethod} from "@/lib/delivery-services";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const params=new URL(request.url).searchParams;
 const cityId=params.get("cityId");
 if(!cityId||cityId.length>128)return NextResponse.json({error:"Select a valid city"},{status:400});
 // Legacy STANDARD is maintained only for older clients. New client integrations
 // must explicitly request LOCAL or NATIONAL to avoid misquoting the service.
 const requested=params.get("service");
 let service:string="STANDARD";
 if(requested){
  try{service=parseDeliveryService(requested);}
  catch{return NextResponse.json({error:"Invalid delivery service"},{status:400});}
 }
 // New delivery modes require an explicit active rate and named courier.
 // No price is calculated from hypothetical coverage.
 if(isNewDeliveryMethod(service)&&!params.get("service"))
  return NextResponse.json({error:"Select a delivery method"},{status:400});
 // No trusted address-level distance provider is connected yet. Never treat a city as proof of <=15 km coverage.
 if(service==="LOCAL")return NextResponse.json({error:"Local delivery address-distance verification is not available yet"},{status:409,headers:{"Cache-Control":"no-store"}});
 const now=new Date();
 const rate=await db.shippingRate.findFirst({
  where:{cityId,active:true,city:{active:true},service,validFrom:{lte:now},OR:[{validUntil:null},{validUntil:{gte:now}}]},
  orderBy:{createdAt:"desc"},
  select:{feeCents:true,service:true,courier:true,city:{select:{name:true,province:true}}}
 });
 if(!rate||isNewDeliveryMethod(service)&&!rate.courier)
  return NextResponse.json({error:"No confirmed courier and delivery fee for this method and city"},{status:404,headers:{"Cache-Control":"no-store"}});
 if(service==="LOCKER_TO_LOCKER"){
  const lockerId=params.get("lockerId");
  if(!lockerId||lockerId.length>128)return NextResponse.json({error:"Select a confirmed locker location"},{status:409,headers:{"Cache-Control":"no-store"}});
  const location=await db.deliveryLocker.findFirst({where:{id:lockerId,cityId,active:true,courier:rate.courier!},select:{id:true,name:true,address:true}});
  if(!location)return NextResponse.json({error:"Locker location is unavailable for this courier"},{status:409,headers:{"Cache-Control":"no-store"}});
  return NextResponse.json({cityId,city:rate.city.name,province:rate.city.province,service:rate.service,serviceName:deliveryServiceLabel(rate.service),courier:rate.courier,locker:location,feeCents:rate.feeCents,currency:"ZAR"},{headers:{"Cache-Control":"no-store"}});
 }
 return NextResponse.json({cityId,city:rate.city.name,province:rate.city.province,service:rate.service,serviceName:deliveryServiceLabel(rate.service),courier:rate.courier,feeCents:rate.feeCents,currency:"ZAR"},{headers:{"Cache-Control":"no-store"}});
}
