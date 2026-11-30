"use server";
import {requireAdmin} from "@/auth";
import {dispatchPendingNotifications} from "@/lib/notification-outbox";
import {redirect} from "next/navigation";
export async function runNotificationDispatch(){
 await requireAdmin();
 try{await dispatchPendingNotifications(10);}
 catch{redirect("/admin/email/queue?result=error");}
 redirect("/admin/email/queue?result=sent");
}
