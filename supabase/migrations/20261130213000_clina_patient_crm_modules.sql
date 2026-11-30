-- CLINA patient comfort modules and clinical CRM
-- Applied schema is mirrored here for repository migration history.
CREATE TABLE IF NOT EXISTS public.patient_backpack_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tag TEXT DEFAULT 'Geral',
  content TEXT NOT NULL,
  discussed_in_appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.patient_backpack_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Paciente gerencia sua mochila" ON public.patient_backpack_notes;
CREATE POLICY "Paciente gerencia sua mochila" ON public.patient_backpack_notes
 FOR ALL TO authenticated USING (patient_id = (SELECT auth.uid())) WITH CHECK (patient_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.patient_session_insights (
  id UUID PRIMARY PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  insight_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.patient_session_insights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Paciente gerencia seus insights" ON public.patient_session_insights;
CREATE POLICY "Paciente gerencia seus insights" ON public.patient_session_insights
 FOR ALL TO authenticated USING (patient_id = (SELECT auth.uid())) WITH CHECK (patient_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.patient_clinical_profiles (
  patient_id UUID PRIMARY PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  emergency_contact_relation TEXT,
  contract_accepted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.patient_clinical_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Paciente edita seu perfil clinico" ON public.patient_clinical_profiles;
CREATE POLICY "Paciente edita seu perfil clinico" ON public.patient_clinical_profiles
 FOR ALL TO authenticated USING (patient_id = (SELECT auth.uid())) WITH CHECK (patient_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Profissional visualiza contato de seus pacientes" ON public.patient_clinical_profiles;
CREATE POLICY "Profissional visualiza contato de seus pacientes" ON public.patient_clinical_profiles
 FOR SELECT TO authenticated USING (EXISTS (
   SELECT 1 FROM public.appointments a JOIN public.professional_profiles p ON p.user_id = a.professional_id
   WHERE a.patient_id = patient_clinical_profiles.patient_id AND p.user_id = (SELECT auth.uid())
 ));

CREATE TABLE IF NOT EXISTS public.clinical_issued_documents (
  id UUID PRIMARY PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL,
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('comparecimento','acompanhamento','encaminhamento','recibo')),
  title TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.clinical_issued_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Profissional gerencia seus documentos" ON public.clinical_issued_documents;
CREATE POLICY "Profissional gerencia seus documentos" ON public.clinical_issued_documents
 FOR ALL TO authenticated USING (EXISTS (
   SELECT 1 FROM public.professional_profiles p
   WHERE p.user_id = clinical_issued_documents.professional_id AND p.user_id = (SELECT auth.uid())
 )) WITH CHECK (EXISTS (
   SELECT 1 FROM public.professional_profiles p
   WHERE p.user_id = clinical_issued_documents.professional_id AND p.user_id = (SELECT auth.uid())
 ));
DROP POLICY IF EXISTS "Paciente visualiza documentos emitidos para si" ON public.clinical_issued_documents;
CREATE POLICY "Paciente visualiza documentos emitidos para si" ON public.clinical_issued_documents
 FOR SELECT TO authenticated USING (patient_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.psychometric_evaluations (
  id UUID PRIMARY PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  professional_id UUID,
  scale_type TEXT NOT NULL CHECK (scale_type IN ('PHQ9','GAD7')),
  score INTEGER NOT NULL,
  severity_level TEXT NOT NULL,
  answers JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.psychometric_evaluations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Paciente gerencia suas avaliacoes" ON public.psychometric_evaluations;
CREATE POLICY "Paciente gerencia suas avaliacoes" ON public.psychometric_evaluations
 FOR ALL TO authenticated USING (patient_id = (SELECT auth.uid())) WITH CHECK (patient_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Profissional le avaliacoes de seus pacientes" ON public.psychometric_evaluations;
CREATE POLICY "Profissional le avaliacoes de seus pacientes" ON public.psychometric_evaluations
 FOR SELECT TO authenticated USING (EXISTS (
   SELECT 1 FROM public.appointments a JOIN public.professional_profiles p ON p.user_id = a.professional_id
   WHERE a.patient_id = psychometric_evaluations.patient_id AND p.user_id = (SELECT auth.uid())
 ));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.patient_backpack_notes, public.patient_session_insights, public.patient_clinical_profiles, public.clinical_issued_documents, public.psychometric_evaluations TO authenticated;
CREATE INDEX IF NOT EXISTS idx_backpack_patient_created ON public.patient_backpack_notes(patient_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_insights_patient_created ON public.patient_session_insights(patient_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clinical_documents_patient_created ON public.clinical_issued_documents(patient_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_psych_eval_patient_scale_created ON public.psychometric_evaluations(patient_id,scale_type,created_at DESC);
