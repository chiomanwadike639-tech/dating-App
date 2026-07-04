'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, loadTokens } from '@/lib/api/client';

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    displayName: '',
    bio: '',
    gender: '',
    relationshipStatus: '',
    country: '',
    state: '',
    city: '',
    occupation: '',
    education: '',
    interests: '',
    religion: '',
  });

  useEffect(() => {
    const tokens = loadTokens();
    if (!tokens) {
      router.push('/auth/login');
      return;
    }
    loadProfile();
  }, [router]);

  const loadProfile = async () => {
    try {
      const res = await authApi.getMe();
      const data = res.data.data;
      setUser(data);
      setForm({
        displayName: data.displayName || '',
        bio: data.bio || '',
        gender: data.gender || '',
        relationshipStatus: data.relationshipStatus || '',
        country: data.country || '',
        state: data.state || '',
        city: data.city || '',
        occupation: data.occupation || '',
        education: data.education || '',
        interests: (data.interests || []).join(', '),
        religion: data.religion || '',
      });
    } catch (err) {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        interests: form.interests.split(',').map((i: string) => i.trim()).filter(Boolean),
      };
      await authApi.updateProfile(payload);
      setSuccess('Profile updated successfully');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900">
        <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Profile Settings</h1>

        <div className="glass-card p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm">{error}</div>}
            {success && <div className="bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 p-3 rounded-xl text-sm">{success}</div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Display Name</label>
                <input type="text" className="input-field" value={form.displayName}
                  onChange={(e) => updateField('displayName', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Gender</label>
                <select className="input-field" value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Bio</label>
              <textarea className="input-field" rows={3} value={form.bio}
                onChange={(e) => updateField('bio', e.target.value)} placeholder="Tell us about yourself..." />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Country</label>
                <input type="text" className="input-field" value={form.country}
                  onChange={(e) => updateField('country', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">State</label>
                <input type="text" className="input-field" value={form.state}
                  onChange={(e) => updateField('state', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">City</label>
                <input type="text" className="input-field" value={form.city}
                  onChange={(e) => updateField('city', e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Occupation</label>
                <input type="text" className="input-field" value={form.occupation}
                  onChange={(e) => updateField('occupation', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Education</label>
                <input type="text" className="input-field" value={form.education}
                  onChange={(e) => updateField('education', e.target.value)} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Interests (comma separated)</label>
              <input type="text" className="input-field" value={form.interests}
                onChange={(e) => updateField('interests', e.target.value)} placeholder="Music, Travel, Sports, Reading" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Religion</label>
              <input type="text" className="input-field" value={form.religion}
                onChange={(e) => updateField('religion', e.target.value)} />
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}