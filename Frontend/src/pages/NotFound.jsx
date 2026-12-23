import { useNavigate } from "react-router-dom";

function NotFound() {
    const navigate = useNavigate();
    return (
        <div className="not-found">
            <h1>404</h1>
            <p>Page not found.</p>
            <button type="button" className="primary-button" onClick={() => navigate("/dashboard")}>
                Go to Dashboard
            </button>
        </div>
    );
}

export default NotFound;
