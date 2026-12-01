import { supabase } from "@/lib/supabase";
function client(){if(!supabase)throw new Error("Backend CLINA indisponível. Verifique a configuração do Supabase.");return supabase;}
export async function listApprovedProfessionals(filters?:{q?:string;category?:string;maxPriceCents?:number}){let q=client().from("professional_profiles").select("user_id,public_name,category,registration_type,registration_number,biography,specialties,session_price_cents,session_duration_minutes,status").eq("status","approved").order("public_name");if(filters?.category)q=q.eq("category",filters.category);if(filters?.maxPriceCents)q=q.lte("session_price_cents",filters.maxPriceCents);if(filters?.q)q=q.or(`public_name.ilike.%${filters.q}%,biography.ilike.%${filters.q}%`);const{data,error}=await q;if(error)throw error;return data??[];}
export async function getProfessional(userId:string){const{data,error}=await client().from("professional_profiles").select("user_id,public_name,category,registration_type,registration_number,biography,specialties,approaches,audiences,rating,reviews_count,session_price_cents,session_duration_minutes,status").eq("user_id",userId).eq("status","approved").maybeSingle();if(error)throw error;return data;}
export async function listAvailableSlots(professionalId:string,from=new Date().toISOString()){const{data,error}=await client().from("availability_slots").select("id,professional_id,starts_at,ends_at,is_available").eq("professional_id",professionalId).eq("is_available",true).gte("starts_at",from).order("starts_at");if(error)throw error;return data??[];}
export async function bookAppointment(slotId:string){const{data,error}=await client().rpc("book_clina_appointment",{p_slot_id:slotId});if(error)throw error;return data as string;}
export async function cancelAppointment(appointmentId:string,reason?:string){const{data,error}=await client().rpc("cancel_clina_appointment",{p_appointment_id:appointmentId,p_reason:reason??null});if(error)throw error;return data as string;}
export async function listMyAppointments(userId:string,role:"patient"|"professional"){const col=role==="patient"?"patient_id":"professional_id";const{data,error}=await client().from("appointments").select("id,patient_id,professional_id,slot_id,starts_at,ends_at,status,price_cents,meeting_url").eq(col,userId).order("starts_at",{ascending:false});if(error)throw error;return data??[];}
export async function listMyDiary(patientId:string){const{data,error}=await client().from("emotional_entries").select("id,patient_id,mood,note,created_at,entry_date,emoji").eq("patient_id",patientId).order("entry_date",{ascending:false});if(error)throw error;return data??[];}
export async function saveDiaryEntry(input:{patient_id:string;mood:number;note:string;emoji:string|null;entry_date?:string}){const{data,error}=await client().from("emotional_entries").upsert(input,{onConflict:"patient_id,entry_date"}).select().single();if(error)throw error;return data;}
export async function listPendingProfessionals(){const{data,error}=await client().from("professional_profiles").select("user_id,public_name,category,registration_type,registration_number,registration_state,biography,specialties,status,created_at").eq("status","pending").order("created_at");if(error)throw error;return data??[];}
export async function reviewProfessional(userId:string,approved:boolean,reason?:string){const{error}=await client().rpc("review_clina_professional",{p_professional_id:userId,p_approved:approved,p_rejection_reason:reason??null});if(error)throw error;}
export async function listMyClinicalRecords(professionalId:string,appointmentId?:string){let q=client().from("medical_records").select("id,appointment_id,patient_id,professional_id,record_type,title,content,created_at,updated_at").eq("professional_id",professionalId);if(appointmentId)q=q.eq("appointment_id",appointmentId);const{data,error}=await q.order("created_at",{ascending:false});if(error)throw error;return data??[];}
export async function saveClinicalRecord(input:{appointment_id:string;patient_id:string;professional_id:string;record_type:string;title:string;content:string}){const{data,error}=await client().from("medical_records").insert(input).select("id,appointment_id,created_at").single();if(error)throw error;return data;}
export async function listMyTransactions(professionalId:string){const{data,error}=await client().from("transactions").select("id,appointment_id,gross_amount_cents,platform_fee_cents,professional_payout_cents,payout_status,created_at").eq("professional_id",professionalId).order("created_at",{ascending:false});if(error)throw error;return data??[];}

export async function listMyEvaluations(patientId:string){const{data,error}=await client().from("evaluations").select("id,appointment_id,professional_id,rating,comment,created_at").eq("patient_id",patientId).order("created_at",{ascending:false});if(error)throw error;return data??[];}
export async function submitEvaluation(input:{appointment_id:string;professional_id:string;rating:number;comment?:string}){
 const db=client();const{data:{user},error:userError}=await db.auth.getUser();if(userError)throw userError;if(!user)throw new Error("Entre na sua conta para avaliar.");
 if(!Number.isInteger(input.rating)||input.rating<1||input.rating>5)throw new Error("A nota deve ser de 1 a 5 estrelas.");
 const{data:appointment,error:appointmentError}=await db.from("appointments").select("id,patient_id,professional_id,starts_at,status").eq("id",input.appointment_id).eq("patient_id",user.id).eq("professional_id",input.professional_id).maybeSingle();if(appointmentError)throw appointmentError;if(!appointment)throw new Error("Consulta não encontrada para sua conta.");
 if(appointment.status!=="completed"||new Date(appointment.starts_at)>=new Date())throw new Error("A avaliação fica disponível somente após uma consulta concluída.");
 const{data:existing,error:existingError}=await db.from("evaluations").select("id").eq("appointment_id",input.appointment_id).eq("patient_id",user.id).maybeSingle();if(existingError)throw existingError;if(existing)throw new Error("Esta consulta já foi avaliada.");
 const{data,error}=await db.from("evaluations").insert({...input,patient_id:user.id,is_public:false}).select("id,appointment_id,rating,comment,created_at").single();if(error)throw error;return data;
}

export async function listPublicProfessionalEvaluations(professionalId:string){const{data,error}=await client().from("evaluations").select("rating,comment,created_at").eq("professional_id",professionalId).eq("is_public",true).order("created_at",{ascending:false}).limit(20);if(error)throw error;return data??[];}


export async function createAvailabilitySlot(input:{professional_id:string;starts_at:string;ends_at:string}){const{data,error}=await client().from("availability_slots").insert({...input,is_available:true}).select("id,starts_at,ends_at,is_available").single();if(error)throw error;return data;}
export async function deleteAvailabilitySlot(slotId:string,professionalId:string){const{error}=await client().from("availability_slots").delete().eq("id",slotId).eq("professional_id",professionalId).eq("is_available",true);if(error)throw error;}

export async function createAvailabilitySlot(input:{professional_id:string;starts_at:string;ends_at:string}){
 const start=new Date(input.starts_at),end=new Date(input.ends_at);
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||start>=end)throw new Error("Intervalo de horário inválido.");
 if(start.getTime()<=Date.now())throw new Error("O horário precisa ser futuro.");
 if(end.getTime()-start.getTime()>3*60*60*1000)throw new Error("O intervalo máximo é de 3 horas.");
 const db=client();
 const{data:overlap,error:overlapError}=await db.from("availability_slots").select("id").eq("professional_id",input.professional_id).eq("is_available",true).lt("starts_at",input.ends_at).gt("ends_at",input.starts_at).limit(1);
 if(overlapError)throw overlapError;
 if(overlap?.length)throw new Error("Este horário se sobrepõe a outro horário disponível.");
 const{data,error}=await db.from("availability_slots").insert({...input,is_available:true}).select("id,professional_id,starts_at,ends_at,is_available").single();
 if(error)throw error;
 return data;
}
export async function deleteAvailabilitySlot(slotId:string,professionalId:string){
 const{error}=await client().from("availability_slots").delete().eq("id",slotId).eq("professional_id",professionalId).eq("is_available",true).gt("starts_at",new Date().toISOString());
 if(error)throw error;
}
