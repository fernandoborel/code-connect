import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AboutPage } from './components/pages/AboutPage'
import { EditProfilePage } from './components/pages/EditProfilePage'
import { FeedPage } from './components/pages/FeedPage'
import { LoginPage } from './components/pages/LoginPage'
import { MyProfilePage } from './components/pages/MyProfilePage'
import { NewPostPage } from './components/pages/NewPostPage'
import { PostDetailsPage } from './components/pages/PostDetailsPage'
import { ProfilePage } from './components/pages/ProfilePage'
import { RegisterPage } from './components/pages/RegisterPage'
import { redirectTarget } from './components/pages/redirectTarget'
import { useSession } from './session'

function App() {
  const { authenticated } = useSession()
  const location = useLocation()
  // Quem já tem sessão não precisa ver login/cadastro: volta para a página que pediu o login
  // (o mesmo destino que LoginPage/RegisterPage usam logo após entrar).
  const leaveAuth = <Navigate to={redirectTarget(location.state)} replace />
  return (
    <Routes>
      <Route path="/" element={<FeedPage />} />
      <Route path="/posts/:postId" element={<PostDetailsPage />} />
      <Route path="/publicar" element={<NewPostPage />} />
      <Route path="/perfil" element={<MyProfilePage />} />
      <Route path="/perfil/editar" element={<EditProfilePage />} />
      <Route path="/perfil/:handle" element={<ProfilePage />} />
      <Route path="/sobre" element={<AboutPage />} />
      <Route path="/login" element={authenticated ? leaveAuth : <LoginPage />} />
      <Route path="/cadastro" element={authenticated ? leaveAuth : <RegisterPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
