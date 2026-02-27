function CTCTimeline({ items }) {
  if (!items?.length) {
    return <p className="profile-empty-timeline">Data not available</p>
  }

  return (
    <ul className="profile-timeline">
      {items.map((entry, index) => (
        <li className="profile-timeline-item" key={`${entry.date || 'unknown'}-${index}`}>
          <div className="timeline-date">{entry.date || 'Date not available'}</div>
          <div className="timeline-ctc">
            CTC: {entry.ctc !== null && entry.ctc !== undefined ? Number(entry.ctc).toLocaleString() : 'Data not available'}
          </div>
        </li>
      ))}
    </ul>
  )
}

export default CTCTimeline
