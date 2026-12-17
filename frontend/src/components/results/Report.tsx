// Rapport : produit par le navigateur à partir de la page de résultats (aucun fichier ne vient du serveur).
// « Imprimer » ouvre la boîte d'impression, où l'on peut choisir « Enregistrer en PDF ».
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'

export function ReportSection() {
  const { t } = useTranslation()
  return (
    <section
      id="report"
      aria-labelledby="rep"
      className="card flex scroll-mt-6 flex-col gap-3 rounded-[18px] px-6 py-[22px] print:hidden"
    >
      <h2 id="rep" className="m-0 font-brand text-xl font-semibold">
        {t('results.download_your_report')}
      </h2>
      <p className="m-0 text-sm text-text-muted">{t('results.report_from_browser')}</p>
      <Button className="min-h-12 self-start px-[22px] text-[15px]" onClick={() => window.print()}>
        {t('results.print_or_save_pdf')}
      </Button>
    </section>
  )
}
