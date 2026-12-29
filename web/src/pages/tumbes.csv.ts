import { months } from '~/story/tumbes'

export function GET() {
  const header =
    'mes,nino_1_2_max_semanal_c,el_tigre_max_diario_m3_s,dias_sin_caudal,lluvia_reportes,lluvia_viviendas_afectadas,lluvia_viviendas_destruidas,inundacion_reportes,inundacion_viviendas_afectadas,inundacion_viviendas_destruidas'
  const rows = months.map(({ month, temperature, flow, missing, rain, flood }) =>
    [month, temperature, flow, missing, ...rain, ...flood].join(','),
  )
  return new Response([header, ...rows, ''].join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  })
}
