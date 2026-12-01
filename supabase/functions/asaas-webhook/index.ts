// Supabase Edge Function: asaas-webhook
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ASAAS_WEBHOOK_TOKEN
import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const secret=Deno.env.get("ASAAS_WEBHOOK_TOKEN");
 if(!secret||req.headers.get("asaas-access-token")!==secret)return json({error:"Unauthorized webhook"},401);
 const payload=await req.json().catch(()=>null);const event=payload?.event;const providerId=payload?.payment?.id;
 if(typeof providerId!=="string"||!providerId)return json({error:"Missing payment id"},400);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
 const paid=["PAYMENT_CONFIRMED","PAYMENT_RECEIVED"].includes(event);
 const failed=["PAYMENT_OVERDUE","PAYMENT_DELETED","PAYMENT_REFUNDED","PAYMENT_REPROVED"].includes(event);
 if(!paid&&!failed)return json({received:true,ignored:true});
 const status=paid?"paid":event==="PAYMENT_REFUNDED"?"refunded":"failed";
 const {data:payment,error}=await db.from("payments").update({status,paid_at:paid?new Date().toISOString():null}).eq("provider","asaas").eq("provider_payment_id",providerId).select("appointment_id,customer_id,professional_id,amount_cents,platform_fee_cents,professional_amount_cents").maybeSingle();
 if(error)return json({error:"Payment status update failed"},500);
 if(!payment)return json({received:true,unmatched:true});
 if(paid){
  const {error:txError}=await db.from("transactions").upsert({appointment_id:payment.appointment_id,patient_id:payment.customer_id,professional_id:payment.professional_id,gross_amount_cents:payment.amount_cents,platform_fee_cents:payment.platform_fee_cents,professional_payout_cents:payment.professional_amount_cents,payout_status:"pending"},{onConflict:"appointment_id"});
  if(txError)return json({error:"Payment confirmed but transaction ledger update failed"},500);
 }
 return json({received:true,status});
});
