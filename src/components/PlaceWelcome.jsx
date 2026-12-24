/* The card in front of a 3D place: how to move about (`children`, as <dt>/<dd>
   pairs), how the loading is going, and the button that lets you in. */
export default function PlaceWelcome({ title, status, progress, action, onEnter, children }) {
  return (
    <div className="gond-viewer__overlay">
      {status === 'error' ? (
        <span className="gond-viewer__status">Couldn&rsquo;t load the {title}. Please try again later.</span>
      ) : (
        <div className="gond-viewer__welcome">
          <h2>{title}</h2>
          <dl>{children}</dl>
          {status === 'ready' ? (
            <button type="button" className="gond-viewer__enter" onClick={onEnter} autoFocus>{action}</button>
          ) : (
            <div className="gond-viewer__progress" role="status">
              <span className="gond-viewer__status">Loading{progress > 0 ? `… ${progress}%` : '…'}</span>
              <div className="gond-viewer__progress-track">
                <div className="gond-viewer__progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
