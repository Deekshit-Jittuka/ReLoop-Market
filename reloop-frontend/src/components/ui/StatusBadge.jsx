import { STATUS_STYLES } from '../../utils/constants.js';
import { humanize } from '../../utils/formatters.js';

export default function StatusBadge({ status }) {
  if (!status) return null;
  return <span className={`status-badge ${STATUS_STYLES[status] || 'st-grey'}`}>{humanize(status)}</span>;
}
