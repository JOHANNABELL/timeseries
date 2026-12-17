// Types des JSON échangés avec l'API. Ils ne sont PAS écrits à la main : ils viennent de schema.gen.ts,
// généré depuis la description OpenAPI du back-end (backend/contrat/openapi.json) par
// `npm run types:api`. `npm run check` vérifie que schema.gen.ts est à jour.
// Ce fichier ne fait que donner des noms courts aux schémas.
import type { components } from './schema.gen'

type S = components['schemas']

export type Language = 'en' | 'fr'

/** Clé de groupe → code de variante, par ex. { BRUIT: 'BRUIT_FAIBLE' }. Une clé absente = inconnue. */
export type Profile = Record<string, string>
/** Clé de modèle → retenu ou non, par ex. { ETS: true }. Les 9 modèles de la matrice doivent y être. */
export type ModelSelection = Record<string, boolean>

// ---- Compte ----
export type User = S['UtilisateurSortie']
export type SignUpRequest = S['InscriptionEntree']
export type SignUpResponse = S['InscriptionSortie']
export type TokenResponse = S['JetonSortie']
export type SignInResponse = S['ConnexionSortie']
export type ResetPasswordRequest = S['ReinitialisationEntree']

// ---- Catalogue ----
export type Labels = S['Libelles']
export type MatrixVersion = S['VersionCourte']
export type Catalog = S['CatalogueSortie']
export type Characteristic = S['GroupeSortie']
export type Variant = S['VarianteSortie']
export type CatalogFamily = S['FamilleSortie']
export type CatalogModel = S['ModeleSortie']

// ---- Analyses ----
export type LaunchRequest = S['LancementEntree']
export type Analysis = S['AnalyseSortie']
export type AnalysisResult = S['ResultatAnalyse']
export type Place = S['Place']
export type Exclusion = S['Exclusion']
export type Scenario = S['Scenario']
export type AnalysisSummary = S['ResumeSortie']
export type AnalysisPage = S['PageSortie']
export type Feedback = S['AvisEntree']
export type FeedbackResponse = S['AvisEnregistreSortie']

// ---- Documentation ----
export type DocFeedback = S['AvisDocEntree']

// ---- Erreurs ----
export type ApiErrorBody = S['ErreurApi']
