/** What the registry says in English about each source the site shows, in Spanish. */
interface SourceCopy {
  readonly name: string
  readonly provider: string
  readonly license?: string
}

const SOURCE_COPY: Readonly<Record<string, SourceCopy>> = {
  'enfen-textos': { name: 'Comunicados oficiales', provider: 'Comisión Multisectorial ENFEN' },
  'senamhi-rios-alerta': { name: 'Niveles de alerta por estación', provider: 'SENAMHI' },
  'mef-gasto-fen': {
    name: 'Gasto en emergencias por El Niño',
    provider: 'Ministerio de Economía y Finanzas',
  },
  'noaa-cpc-nino-weekly': {
    name: 'Temperatura semanal del mar por región Niño',
    provider: 'Centro de Predicción Climática de NOAA (CPC)',
  },
  'enfen-communique': {
    name: 'Comunicado oficial del ENFEN',
    provider: 'Comisión Multisectorial ENFEN',
  },
  'noaa-oisst': {
    name: 'Temperatura diaria del mar, OISST 2.1',
    provider: 'NOAA NCEI',
    license: 'Uso y redistribución libres, sin licencia formal',
  },
  'senamhi-caudal-tumbes': {
    name: 'Caudal diario del río Tumbes en la estación El Tigre',
    provider: 'Senamhi, publicado en CAMELS-PE',
    license: 'CC BY 4.0. CAMELS-PE, doi.org/10.5281/zenodo.21195425',
  },
  chirps: {
    name: 'Lluvia por satélite y estaciones, CHIRPS v3',
    provider: 'Climate Hazards Center, Universidad de California en Santa Bárbara',
    license:
      'CC BY 4.0. CHIRPS v3, Climate Hazards Center, UC Santa Barbara, con FEWS NET y USGS EROS',
  },
}

export const sourceCopy = (id: string): SourceCopy => {
  const copy = SOURCE_COPY[id]
  if (!copy) throw new Error(`[sourceCopy] ${id} is shown on the site and has no Spanish copy`)
  return copy
}
