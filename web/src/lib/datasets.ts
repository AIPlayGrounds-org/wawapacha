import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'
import { type Dataset, type DatasetId, datasetIds } from '~/generated/dataset'
import type { DatasetFor } from '~/lib/datasetTypes'
import datasetSchema from '../../../schema/dataset.schema.json'

/** The build runs from `web/`. The variable points a local build at another copy of the data. */
const DATA_DIR = process.env.WAWAPACHA_DATA_DIR ?? resolve('../data')

const ajv = new Ajv2020({ allErrors: true, strict: false })
const matchesSchema = ajv.compile<Dataset>(datasetSchema)

export const isDatasetId = (id: string): id is DatasetId =>
  (datasetIds as readonly string[]).includes(id)

const invalid = (id: DatasetId, detail: string) =>
  new Error(`[datasets] data/${id}.json is invalid: ${detail}`)

const schemaErrors = () =>
  (matchesSchema.errors ?? [])
    .map((error) => `${error.instancePath || '$'} ${error.message ?? 'is invalid'}`)
    .join('; ')

export const validateDataset = <Id extends DatasetId>(id: Id, value: unknown): DatasetFor<Id> => {
  if (!matchesSchema(value)) throw invalid(id, schemaErrors())
  if (value.id !== id) throw invalid(id, `id is ${value.id}, expected ${id}`)

  return value as unknown as DatasetFor<Id>
}

/** Reads the file at build time, since bundling the largest datasets takes gigabytes of memory. */
export const loadDataset = <Id extends DatasetId>(id: Id): DatasetFor<Id> =>
  validateDataset(id, JSON.parse(readFileSync(resolve(DATA_DIR, `${id}.json`), 'utf8')))
