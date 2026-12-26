import { describe, expect, it } from 'vitest'
import type { DatasetId } from '~/generated/dataset'
import { loadDataset, validateDataset } from '~/lib/datasets'
import { geometryFixture } from './fixtures/geometry'

describe('loadDataset', () => {
  it('loads a dataset with its narrowed record fields', () => {
    const oni = loadDataset('noaa-cpc-oni')

    expect(oni.id).toBe('noaa-cpc-oni')
    expect(oni.records[0].anomaly).toEqual(expect.any(Number))
  })
})

describe('validateDataset', () => {
  it('accepts a dataset that matches the schema', () => {
    expect(validateDataset('limites-inei-ign', geometryFixture).records[0].version).toBe('v01')
  })

  it('rejects a dataset stored under another id', () => {
    expect(() => validateDataset('noaa-cpc-oni', geometryFixture)).toThrow(
      '[datasets] data/noaa-cpc-oni.json is invalid: id is limites-inei-ign',
    )
  })

  it.each([
    ['noaa-cpc-oni', 'anomaly'],
    ['noaa-cpc-nino-weekly', 'nino_1_2_sst'],
    ['limites-inei-ign', 'version'],
    ['noaa-cpc-outlook', 'categories'],
    ['open-meteo-glofas', 'river_discharge'],
    ['enfen-communique', 'status'],
    ['noaa-oisst', 'lat'],
    ['noaa-ersst', 'nino3_anomaly'],
  ] as [DatasetId, string][])('rejects a record of %s without its %s', (id, field) => {
    const malformed = structuredClone(loadDataset(id)) as unknown as {
      records: Record<string, unknown>[]
    }
    delete malformed.records[0]![field]

    expect(() => validateDataset(id, malformed)).toThrow(`[datasets] data/${id}.json is invalid:`)
  })
})
