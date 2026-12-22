import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCcw,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { TransactionStatus } from '@/types'

export function StatusBadge({ status }: { status: TransactionStatus }) {
  switch (status) {
    case 'Successful':
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Successful
        </Badge>
      )
    case 'Refund Received':
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Refund Received
        </Badge>
      )
    case 'Pending':
      return (
        <Badge variant="warning">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      )
    case 'Refund Initiated':
      return (
        <Badge variant="default">
          <RefreshCcw className="h-3 w-3" />
          Refund Initiated
        </Badge>
      )
    case 'Failed':
      return (
        <Badge variant="danger">
          <XCircle className="h-3 w-3" />
          Failed
        </Badge>
      )
    case 'Needs Review':
      return (
        <Badge variant="danger">
          <AlertTriangle className="h-3 w-3" />
          Needs Review
        </Badge>
      )
  }
}
