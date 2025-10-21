import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, Shield, UserPlus, LogIn } from 'lucide-react'
import { adminLogin, adminRegister } from '../api/auth'

export default function AdminLogin() {
	const [showPassword, setShowPassword] = useState(false)
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [name, setName] = useState('')
	const [mode, setMode] = useState<'login' | 'register'>('login')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const navigate = useNavigate()

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setError('')
		setLoading(true)
		try {
			if (mode === 'login') {
				const res = await adminLogin(email, password)
				localStorage.setItem('admin_token', res.token)
				localStorage.setItem('admin_profile', JSON.stringify(res.admin))
				navigate('/')
			} else {
				await adminRegister(email, name || 'Admin User', password)
				// auto switch to login after register
				setMode('login')
			}
		} catch (err: any) {
			const msg = err?.response?.data?.error || err?.message || 'Request failed'
			setError(msg)
		} finally {
			setLoading(false)
		}
	}

	return (
		<div className="min-h-screen bg-gray-50">
			<div className="bg-white shadow-sm">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex justify-between items-center py-6">
						<div className="flex items-center">
							<div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
								<Shield className="h-5 w-5 text-white" />
							</div>
							<h1 className="ml-3 text-2xl font-bold text-gray-900">Admin Portal</h1>
						</div>
						<div className="text-sm text-gray-500">Secure Access</div>
					</div>
				</div>
			</div>

			<div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-12">
				<div className="bg-white p-8 rounded-lg shadow-lg border border-gray-200">
					<div className="text-center mb-6">
						<div className="mx-auto h-16 w-16 bg-primary-600 rounded-full flex items-center justify-center">
							<Shield className="h-8 w-8 text-white" />
						</div>
						<h2 className="mt-4 text-2xl font-bold text-gray-900">{mode === 'login' ? 'Admin Sign In' : 'Register Admin'}</h2>
						<p className="mt-2 text-sm text-gray-600">{mode === 'login' ? 'Enter your admin credentials' : 'Create a new admin account'}</p>
					</div>

					{error && (
						<div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</div>
					)}

					<form className="space-y-5" onSubmit={handleSubmit}>
						{mode === 'register' && (
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
								<input
									type="text"
									value={name}
									onChange={(e) => setName(e.target.value)}
									className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
									placeholder="Admin Name"
									required
								/>
							</div>
						)}

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
							<div className="relative">
								<Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
								<input
									id="email"
									name="email"
									type="email"
									autoComplete="email"
									required
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
									placeholder="admin@company.com"
								/>
							</div>
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
							<div className="relative">
								<Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
								<input
									id="password"
									name="password"
									type={showPassword ? 'text' : 'password'}
									autoComplete="current-password"
									required
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
									placeholder="Enter your password"
								/>
								<button
									type="button"
									className="absolute inset-y-0 right-0 pr-3 flex items-center"
									onClick={() => setShowPassword(!showPassword)}
								>
									{showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
								</button>
							</div>
						</div>

						<button
							type="submit"
							disabled={loading}
							className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors duration-200"
						>
							{mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
							{loading ? (mode === 'login' ? 'Signing in...' : 'Registering...') : (mode === 'login' ? 'Sign in to Dashboard' : 'Register Admin')}
						</button>
					</form>

					<div className="mt-4 text-center">
						<button
							onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
							className="text-sm text-primary-600 hover:text-primary-500"
						>
							{mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'}
						</button>
					</div>
				</div>
			</div>
		</div>
	)
}








