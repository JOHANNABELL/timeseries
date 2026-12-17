// Parcours complets sur l'API simulée : connexion, accueil, analyse, résultats, relance, avis, déconnexion.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, DEMO_PASSWORD, db } from '../mocks/db'
import catalogue from '../mocks/catalogue.json'
import en from '../i18n/locales/en.json'
import fr from '../i18n/locales/fr.json'
import { renderApp } from './render'

// Libellés du catalogue simulé (structure de la matrice v10 ; libellés anglais absents → libellés français).
const groupLabel = (key: string) =>
  [...catalogue.data_characteristics, ...catalogue.task_characteristics].find((g) => g.key === key)!.label.fr!
const variantShort = (code: string) => {
  const variant = [...catalogue.data_characteristics, ...catalogue.task_characteristics]
    .flatMap((g) => g.variants)
    .find((v) => v.code === code)!
  return variant.label.fr!.split(' : ').slice(1).join(' : ')
}

async function signIn(user = userEvent.setup()) {
  await user.type(await screen.findByLabelText(en.auth.email), DEMO_EMAIL)
  await user.type(screen.getByLabelText(en.auth.password), DEMO_PASSWORD)
  await user.click(screen.getByRole('button', { name: en.common.nav.sign_in }))
  return user
}

describe('compte', () => {
  it('renvoie vers la connexion une page protégée, puis y revient après connexion', async () => {
    renderApp('/analyses')
    expect(await screen.findByRole('heading', { name: en.auth.welcome_back })).toBeInTheDocument()

    await signIn()

    expect(await screen.findByRole('heading', { level: 1, name: en.analyses.title })).toBeInTheDocument()
    // Les trois analyses de démonstration sont listées.
    expect(await screen.findAllByRole('link', { name: new RegExp(`^${en.analyses.open}`) })).toHaveLength(3)
  })

  it('affiche le message du serveur pour un mauvais mot de passe', async () => {
    const user = userEvent.setup()
    renderApp('/auth')
    await user.type(await screen.findByLabelText(en.auth.email), DEMO_EMAIL)
    await user.type(screen.getByLabelText(en.auth.password), 'wrong-password')
    await user.click(screen.getByRole('button', { name: en.common.nav.sign_in }))

    expect(await screen.findByRole('alert')).toHaveTextContent(en.errors.INVALID_CREDENTIALS)
  })

  it('crée un compte, montre les erreurs du serveur par champ, puis demande la confirmation', async () => {
    const user = userEvent.setup()
    renderApp('/auth?tab=signup')
    await user.type(await screen.findByLabelText(en.auth.email), 'new@company.com')
    await user.type(screen.getByLabelText(en.auth.password), 'short')
    await user.type(screen.getByLabelText(en.auth.confirm_password), 'short')
    await user.click(screen.getByRole('button', { name: en.auth.create_my_account }))

    expect(await screen.findByText(en.errors.password_too_short)).toBeInTheDocument()
    expect(screen.getByText(en.errors.consent_required)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(en.auth.password))
    await user.type(screen.getByLabelText(en.auth.password), 'a-long-enough-password')
    await user.clear(screen.getByLabelText(en.auth.confirm_password))
    await user.type(screen.getByLabelText(en.auth.confirm_password), 'a-long-enough-password')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: en.auth.create_my_account }))

    expect(await screen.findByRole('heading', { name: en.auth.confirm_your_email })).toBeInTheDocument()
    expect(db.findUser('new@company.com')?.confirmed).toBe(false)
  })

  it('confirme l’email avec le jeton du lien', async () => {
    const user = db.addUser('ana@company.com', 'a-long-enough-password', 'en')
    const token = db.mailToken(user.email, 'confirm')
    renderApp(`/confirm-email?token=${token}`)

    expect(await screen.findByText(en.auth.email_confirmed)).toBeInTheDocument()
    expect(db.findUser('ana@company.com')?.confirmed).toBe(true)
  })

  it('choisit un nouveau mot de passe depuis le lien reçu, puis revient à la connexion', async () => {
    const user = userEvent.setup()
    const token = db.mailToken(DEMO_EMAIL, 'reset')
    renderApp(`/reset-password?token=${token}`)
    await user.type(await screen.findByLabelText(en.auth.new_password), 'another-long-password')
    await user.type(screen.getByLabelText(en.auth.confirm_new_password), 'another-long-password')
    await user.click(screen.getByRole('button', { name: en.auth.save_my_new_password }))

    expect(await screen.findByText(en.auth.your_password_has_been)).toBeInTheDocument()
    expect(db.findUser(DEMO_EMAIL)?.password).toBe('another-long-password')
  })
})

describe('analyse', () => {
  it('lance la matrice, affiche le top 3, puis relance avec un profil modifié sans toucher l’analyse d’origine', async () => {
    renderApp('/analysis/new')
    const user = await signIn()

    // Le formulaire est construit depuis le catalogue : sept caractéristiques des données, trois de la tâche.
    expect(
      await screen.findByRole('heading', { level: 1, name: en.analysis.choose_your_data_and }),
    ).toBeInTheDocument()
    expect(await screen.findAllByRole('radiogroup')).toHaveLength(10)

    const linearity = screen.getByRole('radiogroup', { name: groupLabel('DYN') })
    await user.click(within(linearity).getByRole('radio', { name: variantShort('DYN_LIN') }))
    await user.click(screen.getByRole('button', { name: en.analysis.launch_the_matrix }))

    expect(
      await screen.findByRole('heading', { level: 1, name: en.results.your_recommendation }),
    ).toBeInTheDocument()
    const top = screen.getByRole('region', { name: en.results.top_3_models_to })
    expect(within(top).getAllByRole('article')).toHaveLength(3)

    const originalId = db.analysesOf(db.findUser(DEMO_EMAIL)!.user_id)[0].analysis_id
    const originalBefore = JSON.stringify(db.analysisFor(db.findUser(DEMO_EMAIL)!.user_id, originalId))

    // Modifier le profil et relancer : le formulaire est prérempli.
    await user.click(screen.getByRole('link', { name: en.results.edit_relaunch }))
    const prefilled = await screen.findByRole('radiogroup', { name: groupLabel('DYN') })
    expect(within(prefilled).getByRole('radio', { name: variantShort('DYN_LIN') })).toHaveAttribute(
      'aria-checked',
      'true',
    )

    await user.click(within(prefilled).getByRole('radio', { name: variantShort('DYN_NLIN') }))
    await user.click(screen.getByRole('button', { name: en.analysis.launch_the_matrix }))
    await screen.findByRole('heading', { level: 1, name: en.results.your_recommendation })

    const owner = db.findUser(DEMO_EMAIL)!.user_id
    const [relaunched] = db.analysesOf(owner)
    expect(relaunched.analysis_id).not.toBe(originalId)
    expect(relaunched.source_analysis_id).toBe(originalId)
    expect(JSON.stringify(db.analysisFor(owner, originalId))).toBe(originalBefore)
  })

  it("n'envoie pas les caractéristiques inconnues et montre les scénarios", async () => {
    renderApp('/analysis/new')
    const user = await signIn()
    // Tout est sur « Inconnu » par défaut : rien n'est inventé à la place de l'utilisateur.
    const horizon = await screen.findByRole('radiogroup', { name: groupLabel('H') })
    expect(within(horizon).getByRole('radio', { name: en.common.variants.unknown })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await user.click(within(horizon).getByRole('radio', { name: variantShort('H_LONG') }))
    await user.click(screen.getByRole('button', { name: en.analysis.launch_the_matrix }))
    await screen.findByRole('heading', { level: 1, name: en.results.your_recommendation })

    const [created] = db.analysesOf(db.findUser(DEMO_EMAIL)!.user_id)
    const stored = db.analysisFor(db.findUser(DEMO_EMAIL)!.user_id, created.analysis_id)!
    expect(stored.task_characteristics).toEqual({ H: 'H_LONG' })
    expect(stored.data_characteristics).toEqual({})
    expect(screen.getByRole('heading', { level: 2, name: en.results.scenarios })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: en.results.full_ranking })).toBeInTheDocument()
  })

  it("enregistre l'avis de l'utilisateur", async () => {
    const owner = db.findUser(DEMO_EMAIL)!.user_id
    const [second] = db.analysesOf(owner).slice(1)
    renderApp(`/analysis/${second.analysis_id}`)
    const user = await signIn()

    await user.click(await screen.findByRole('button', { name: en.common.yes }))
    await user.click(screen.getByRole('button', { name: en.results.send }))

    expect(await screen.findByText(en.results.feedback_saved)).toBeInTheDocument()
    expect(db.analysisFor(owner, second.analysis_id)?.feedback?.useful).toBe(true)
  })

  it("répond « analyse introuvable » pour l'analyse d'un autre utilisateur", async () => {
    renderApp('/analysis/00000000-0000-0000-0000-000000000000')
    await signIn()
    expect(await screen.findByRole('alert')).toHaveTextContent(en.errors.NOT_FOUND)
  })
})

describe('interface', () => {
  it('passe en français, garde le choix et met à jour <html lang>', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const [group] = await screen.findAllByRole('group', { name: en.common.language })
    await user.click(within(group).getByRole('button', { name: 'fr' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: fr.home.time_series_prediction_models }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('fr')
    expect(window.localStorage.getItem('ts_lang')).toBe('fr')
  })

  it('ouvre la documentation, bascule en vue technique et passe à la page suivante', async () => {
    const user = userEvent.setup()
    renderApp('/docs/noise')
    expect(
      await screen.findByRole('heading', { level: 1, name: en.docs.pages.noise.title }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: en.docs.technical }))
    expect(screen.getByRole('tab', { name: en.docs.technical })).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('link', { name: `${en.docs.pages.dimensionality.title} →` }))
    expect(
      await screen.findByRole('heading', { level: 1, name: en.docs.pages.dimensionality.title }),
    ).toBeInTheDocument()
    // La vue technique est gardée d'une page à l'autre.
    expect(screen.getByRole('tab', { name: en.docs.technical })).toHaveAttribute('aria-selected', 'true')
  })

  it('envoie un avis sur une page de documentation, avec un commentaire facultatif', async () => {
    const user = userEvent.setup()
    renderApp('/docs/noise')
    await screen.findByRole('heading', { level: 1, name: en.docs.pages.noise.title })
    await user.click(screen.getByRole('button', { name: en.common.no }))
    await user.type(screen.getByLabelText(en.docs.comment_label), 'Il manque un exemple.')
    await user.click(screen.getByRole('button', { name: en.docs.send_feedback }))
    expect(await screen.findByText(en.docs.feedback_thanks)).toBeInTheDocument()
  })

  it('montre la page introuvable pour une adresse inconnue', async () => {
    renderApp('/nowhere')
    expect(await screen.findByRole('heading', { name: en.common.not_found_title })).toBeInTheDocument()
  })

  it('déconnecte et oublie les données de l’utilisateur', async () => {
    renderApp('/home')
    const user = await signIn()
    // « Welcome back » est aussi le titre de la connexion : on attend un titre propre à l'accueil connecté.
    await screen.findByRole('heading', { level: 2, name: en.dashboard.recent_title })

    await user.click(screen.getAllByRole('button', { name: en.common.account_menu })[0])
    await user.click(screen.getByRole('button', { name: en.common.sign_out }))

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: en.home.time_series_prediction_models }),
      ).toBeInTheDocument(),
    )
    expect(db.session()).toBeNull()
  })
})
