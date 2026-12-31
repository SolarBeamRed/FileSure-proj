import styles from './Toast.module.css';

interface Props {
  message: string;
  /** Moves focus to Undo, for when the control that was used has disappeared. */
  takeFocus: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Stays until dismissed: an edit to someone's list should not vanish from view. */
export function Toast({ message, takeFocus, onUndo, onDismiss }: Props) {
  return (
    <div className={styles.toast} role="status">
      <p>{message}</p>
      <button type="button" onClick={onUndo} autoFocus={takeFocus}>
        Undo
      </button>
      <button type="button" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
