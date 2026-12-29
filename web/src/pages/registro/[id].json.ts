import { departments } from '~/story/damage'
import { ledger } from '~/story/ledger'

export const getStaticPaths = () =>
  departments.map((department, id) => ({ params: { id: String(id) }, props: { department } }))

export function GET({ props }: { props: { department: string } }) {
  return Response.json(ledger(props.department))
}
