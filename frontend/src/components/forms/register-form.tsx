'use client'

import { useState } from 'react'
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton'

interface RegisterFormProps {
  onSubmit: (data: { name: string; email: string; password: string; role: string }) => void
  loading?: boolean
}

export function RegisterForm({ onSubmit, loading }: RegisterFormProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('BUYER')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ name, email, password, role })
  }

  const handleGoogleSuccess = () => {
    // Google login handled by auth context
    console.log('Google login successful')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label>Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full border p-2"
        />
      </div>
      <div>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border p-2"
        />
      </div>
      <div>
        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full border p-2"
        />
      </div>

      {/* <div>
        <label>Role</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full border p-2"
        >
          <option value="BUYER">Buyer</option>
          <option value="SELLER">Seller</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div> */}

      <button type="submit" disabled={loading}>
        {loading ? 'Registering...' : 'Register'}
      </button>

        {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with email</span>
              </div>
            </div>
      
        <GoogleLoginButton onSuccess={handleGoogleSuccess} className="w-full" />
            
    </form>
  )
}