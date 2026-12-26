import type { Dataset, DatasetId, DatasetRecordMap } from '~/generated/dataset'

export type DatasetFor<Id extends DatasetId> = Omit<Dataset, 'id' | 'records'> & {
  id: Id
  records: [DatasetRecordMap[Id], ...DatasetRecordMap[Id][]]
}
