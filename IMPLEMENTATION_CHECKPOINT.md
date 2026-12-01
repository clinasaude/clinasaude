# CLINA — GitHub implementation checkpoint

Branch: `implementation/github-clina-functionalization`
Base: `main`

## Verified in the repository
- Supabase client points to project `kpsxjcorglvovolsmcrf` and uses a publishable key.
- Authentication provider reads user profiles from `profiles`.
- Patient portal reads appointments from `appointments` and diary entries from `emotional_entries`.
- Professional portal reads appointments, clinical records from `medical_records`, and financial entries from `transactions`.
- Admin portal uses `professional_profiles` and RPC `review_clina_professional`.
- The patient welcoming page `src/routes/_authenticated/paciente-acolhimento.tsx` persists backpack notes and session insights in browser localStorage.
- The professional CRM `src/routes/_authenticated/profissional-crm.tsx` stores demo patient records, private notes, and PHQ-9/GAD-7 scores in localStorage; it contains a demonstrative patient.

## Work sequence (do not expose clinical data or bypass RLS)
1. Replace local-only patient CRM data with real, authorized Supabase data and remove demo patient.
2. Move patient welcoming notes/insights to persistent Supabase storage, after verifying table columns and RLS.
3. Verify role mapping, profile creation and route guards against the live schema.
4. Align table/column names and status values between front-end and database.
5. Review booking RPC, professional-review RPC, RLS policies, and audit access.
6. Connect payment provider/webhooks and teleconsultation only after credentials and provider setup.
7. Run production build/lint and verify key flows; report remaining secrets/configuration tasks.

## Safety
- Do not use demo patient data as real clinical records.
- Do not relax RLS to make the frontend work.
- Do not commit secret keys.
- Clinical notes and assessment responses must not remain in browser-only storage for production use.
