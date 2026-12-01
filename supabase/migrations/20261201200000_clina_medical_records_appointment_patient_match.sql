-- CLINA: harden clinical records so each row matches the linked appointment patient.
DROP POLICY IF EXISTS medical_records_assigned_professional_only ON public.medical_records;
CREATE POLICY medical_records_assigned_professional_only
ON public.medical_records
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
  AND EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE a.id = medical_records.appointment_id
      AND a.professional_id = (SELECT auth.uid())
      AND a.patient_id = medical_records.patient_id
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
  AND EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE a.id = medical_records.appointment_id
      AND a.professional_id = (SELECT auth.uid())
      AND a.patient_id = medical_records.patient_id
  )
);
