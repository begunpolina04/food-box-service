import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginPage from "./components/LoginPage";
import PlanList from "./components/PlanList";

function MainApp() {
  const { user } = useAuth();
  return user ? <PlanList /> : <LoginPage />;
}

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
