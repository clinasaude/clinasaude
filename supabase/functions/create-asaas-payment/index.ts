// Supabase Edge Function: create-asaas-payment
// Required secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
// ASAAS_API_KEY, ASAAS_API_URL (default sandbox URL).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const token=req.headers.get("Authorization");if(!token)return json({error:"Authentication required"},401);
  const userClient=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:token}}});
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:{user},error:userErr}=await userClient.auth.getUser();if(userErr||!user)return json({error:"Invalid session"},401);
  const body=await req.json().catch(()=>null);const appointmentId=body?.appointment_id;
  if(typeof appointmentId!=="string"||!appointmentId)return json({error:"appointment_id required"},400);
  const {data:appointment,error:appointmentErr}=await admin.from("appointments").select("id,patient_id,professional_id,status,price_cents,starts_at").eq("id",appointmentId).single();
  if(appointmentErr||!appointment)return json({error:"Appointment not found"},404);
  if(appointment.patient_id!==user.id)return json({error:"Forbidden"},403);
  if(["cancelled","canceled","completed"].includes(String(appointment.status).toLowerCase()))return json({error:"Appointment cannot be paid"},409);
  const amountCents=Number(appointment.price_cents);if(!Number.isSafeInteger(amountCents)||amountCents<=0)return json({error:"Invalid appointment amount"},422);
  const {data:existing}=await admin.from("payments").select("id,status,provider_payment_id").eq("appointment_id",appointmentId).eq("customer_id",user.id).eq("provider","asaas").in("status",["pending","paid"]).maybeSingle();
  if(existing?.status==="paid")return json({error:"Already paid",payment_id:existing.id},409);
  const {data:profile}=await admin.from("profiles").select("full_name,phone").eq("id",user.id).maybeSingle();
  const apiKey=Deno.env.get("ASAAS_API_KEY");if(!apiKey)return json({error:"Payment provider not configured"},503);
  const apiUrl=(Deno.env.get("ASAAS_API_URL")||"https://api-sandbox.asaas.com/v3").replace(/\/$/,"");
  const headers={"Content-Type":"application/json","access_token":apiKey};
  let customerId="";
  const customerRes=await fetch(apiUrl+"/customers",{method:"POST",headers,body:JSON.stringify({name:profile?.full_name||user.email||"Paciente CLINA",email:user.email,phone:profile?.phone||undefined,externalReference:user.id})});
  const customerBody=await customerRes.json().catch(()=>({}));
  if(customerRes.ok&&customerBody.id)customerId=customerBody.id;
  else if(customerBody.errors?.some((e:any)=>String(e.description||"").toLowerCase().includes("already"))){
    const lookup=await fetch(apiUrl+"/customers?email="+encodeURIComponent(user.email||""),{headers});const list=await lookup.json().catch(()=>({}));customerId=list.data?.[0]?.id||"";
  }
  if(!customerId)return json({error:"Unable to create or find payment customer",provider:customerBody},502);
  const dueDate=new Date(Date.now()+86400000).toISOString().slice(0,10);
  const charge=await fetch(apiUrl+"/payments",{method:"POST",headers,body:JSON.stringify({customer:customerId,billingType:"PIX",value:amountCents/100,dueDate,description:"Consulta CLINA",externalReference:appointmentId})});
  const chargeBody=await charge.json().catch(()=>({}));
  if(!charge.ok||!chargeBody.id)return json({error:"Payment provider rejected charge",details:chargeBody},502);
  const qrRes=await fetch(apiUrl+"/payments/"+chargeBody.id+"/pixQrCode",{headers});
  const qr=await qrRes.json().catch(()=>({}));
  const platformFee=Math.round(amountCents*0.2),professionalAmount=amountCents-platformFee;
  const {data:payment,error:saveErr}=await admin.from("payments").insert({appointment_id:appointmentId,customer_id:user.id,professional_id:appointment.professional_id,provider:"asaas",provider_payment_id:chargeBody.id,amount_cents:amountCents,platform_fee_cents:platformFee,professional_amount_cents:professionalAmount,status:"pending"}).select("id").single();
  if(saveErr){return json({error:"Charge created but local payment record failed. Contact support with provider payment ID.",provider_payment_id:chargeBody.id},500);}
  return json({payment_id:payment.id,provider_payment_id:chargeBody.id,status:"pending",pix_copy_paste:qr.payload||null,pix_qr_image:qr.encodedImage||null,expires_at:qr.expirationDate||null});
 }catch(e){return json({error:e instanceof Error?e.message:"Unexpected payment error"},500)}
});
