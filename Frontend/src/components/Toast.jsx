import { useEffect } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";

function Toast({ message, type = "success", onClose }) {
    useEffect(() => {
        if (!message) return;
        const timeout = window.setTimeout(onClose, 3500);
        return () => window.clearTimeout(timeout);
    }, [message, onClose]);

    if (!message) return null;

    return (
        <div className={`toast ${type}`} role="status">
            {type === "success" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{message}</span>
            <button type="button" onClick={onClose} aria-label="Close notification">
                <X size={16} />
            </button>
        </div>
    );
}

export default Toast;
