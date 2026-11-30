import {db} from "@/lib/db";
import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
/** A locker is shown only when its corresponding courier has an active rate. */
export async function GET(request:Request){
 const cityId=new URL(request.url).searchParams.get("cityId");
 if(!cityId||cityId.length>128)return NextResponse.json({error:"Select a city"},{status:400});
 try{
  const now=new Date();
  const rates=await db.shippingRate.findMany({
   where:{cityId,service:"LOCKER_TO_LOCKER",active:true,city:{active:true},
    validFrom:{lte:now},OR:[{validUntil:null},{validUntil:{gte:now}}],courier:{not:null}},
   select:{courier:true}
  });
  const couriers=rates.map(x=>x.courier).filter((x):x is string=>Boolean(x));
  if(!couriers.length)return NextResponse.json({lockers:[]},{headers:{"Cache-Control":"no-store"}});
  const lockers=await db.deliveryLocker.findMany({
   where:{cityId,courier:{in:couriers},active:true},
   select:{id:true,name:true,address:true,courier:true},
   orderBy:[{courier:"asc"},{name:"asc"}],take:150
  });
  return NextResponse.json({lockers},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Locker locations unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
