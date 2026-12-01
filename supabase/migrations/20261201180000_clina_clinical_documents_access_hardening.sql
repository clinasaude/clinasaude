-- CLINA: restrict professional-issued documents to the professional's own patients and appointments.
-- Patients may still read documents addressed to them via the separate patient SELECT policy.
DROP POLICY IF EXISTS "Profissional gerencia seus documentos" ON public.clinical_issued_documents;
CREATE POLICY "Profissional gerencia seus documentos"
ON public.clinical_issued_documents
FOR ALL TO authenticated
USING (
  professional_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.professional_profiles pp ON pp.user_id = p.id
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'professional'
      AND pp.status = 'approved'
  )
  AND appointment_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE a.id = clinical_issued_documents.appointment_id
      AND a.patient_id = clinical_issued_documents.patient_id
      AND a.professional_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  professional_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.professional_profiles pp ON pp.user_id = p.id
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'professional'
      AND pp.status = 'approved'
  )
  AND appointment_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE a.id = clinical_issued_documents.appointment_id
      AND a.patient_id = clinical_issued_documents.patient_id
      AND a.professional_id = (SELECT auth.uid())
  )
);
