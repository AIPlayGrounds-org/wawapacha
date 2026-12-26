import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { datasetIdsSource, recordTypes } from '../scripts/dataset-ids'
import { datasetIds } from '~/generated/dataset'
import catalog from '~/generated/source-catalog.json'

const schema = JSON.parse(
  readFileSync(resolve(process.cwd(), '../schema/dataset.schema.json'), 'utf8'),
)

const oneRule = {
  ...schema,
  allOf: schema.allOf.filter(
    (rule: { if: { properties: { id: { const: string } } } }) =>
      rule.if.properties.id.const === 'noaa-cpc-oni',
  ),
}

describe('dataset ids', () => {
  it('lists every source of the generated catalog', () => {
    expect([...datasetIds]).toEqual(catalog.sources.map((source) => source.id))
  })

  it('names the record type the schema assigns to each source', () => {
    expect(recordTypes(schema, [...datasetIds])).toMatchObject({
      'noaa-cpc-oni': 'OniRecord',
      'noaa-oisst': 'GridRecord',
    })
  })

  it('falls back to the generic record for a source the schema does not map', () => {
    expect(recordTypes(oneRule, ['noaa-cpc-oni', 'new-source'])).toEqual({
      'noaa-cpc-oni': 'OniRecord',
      'new-source': 'DatasetRecord',
    })
  })

  it('rejects a schema rule for an id the catalog does not list', () => {
    expect(() => recordTypes(oneRule, ['new-source'])).toThrow(/not in the source catalog/)
  })

  it('writes the ids and the record map', () => {
    const source = datasetIdsSource({ $defs: {} }, ['daily-source', 'hand'])

    expect(source).toContain("  'daily-source',\n  'hand',\n] as const")
    expect(source).toContain("  'daily-source': DatasetRecord\n  hand: DatasetRecord\n")
  })
})
