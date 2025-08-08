import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/authContext";
import { supabase } from "@/supabaseClient";
import { ModeToggle } from '@/components/mode-toggle';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    phone: '',
    company: '',
    position: '',
    address: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [debugInfo, setDebugInfo] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear field errors when user types
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    let isValid = true;

    // Required fields
    if (!formData.email) {
      errors.email = 'Email is required';
      isValid = false;
    }

    if (!formData.password) {
      errors.password = 'Password is required';
      isValid = false;
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
      isValid = false;
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    if (!formData.full_name) {
      errors.full_name = 'Full name is required';
      isValid = false;
    }

    // Optional but encouraged fields
    if (!formData.phone) {
      errors.phone = 'Please provide a phone number';
    }

    if (!formData.company) {
      errors.company = 'Please provide a company name';
    }

    if (!formData.position) {
      errors.position = 'Please provide your position';
    }

    if (!formData.address) {
      errors.address = 'Please provide your address';
    }

    setFieldErrors(errors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setDebugInfo(null);
    
    // Validate form
    const isValid = validateForm();
    
    // Check if required fields are valid
    if (!isValid) {
      setIsLoading(false);
      setError('Please correct the errors in the form');
      return;
    }
    
    // Check if user wants to proceed with incomplete profile
    const hasIncompleteFields = !formData.phone || !formData.company || !formData.position || !formData.address;
    
    if (hasIncompleteFields) {
      const confirmed = window.confirm(
        'Some profile fields are incomplete. It is recommended to fill all fields for a complete profile. Do you want to continue anyway?'
      );
      
      if (!confirmed) {
        setIsLoading(false);
        return;
      }
    }
    
    try {
      // Register with Supabase Auth with complete user metadata
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.full_name || '',
            avatar_url: '',
            phone: formData.phone || '',
            company: formData.company || '',
            position: formData.position || '',
            address: formData.address || ''
          }
        }
      });
      
      if (authError) {
        setDebugInfo(`Auth error: ${JSON.stringify(authError)}`);
        throw authError;
      }
      
      if (!authData?.user?.id) {
        setDebugInfo('Auth succeeded but no user ID was returned');
        throw new Error('No user ID returned from authentication');
      }
      
      // Success - redirect to login
      navigate('/login', { 
        state: { message: 'Registration successful! Please check your email to confirm your account.' } 
      });
    } catch (error: any) {
      console.error('Registration failed', error);
      setError(error?.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Create an account</CardTitle>
          <CardDescription className="text-center">
            Enter your information to create your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-md text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}
            
            {debugInfo && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md text-amber-600 dark:text-amber-400 text-xs overflow-auto max-h-32">
                <strong>Debug Info:</strong><br/>
                {debugInfo}
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email" 
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                required
                className={fieldErrors.email ? "border-red-500" : ""}
              />
              {fieldErrors.email && (
                <p className="text-xs text-red-500">{fieldErrors.email}</p>
              )}
            </div>
            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password" 
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className={fieldErrors.password ? "border-red-500" : ""}
                />
                {fieldErrors.password && (
                  <p className="text-xs text-red-500">{fieldErrors.password}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password" 
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className={fieldErrors.confirmPassword ? "border-red-500" : ""}
                />
                {fieldErrors.confirmPassword && (
                  <p className="text-xs text-red-500">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                type="text" 
                value={formData.full_name}
                onChange={handleChange}
                placeholder="John Smith"
                required
                className={fieldErrors.full_name ? "border-red-500" : ""}
              />
              {fieldErrors.full_name && (
                <p className="text-xs text-red-500">{fieldErrors.full_name}</p>
              )}
            </div>
            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel" 
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+123456789"
                  className={fieldErrors.phone ? "border-red-500" : ""}
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-red-500">{fieldErrors.phone}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <Input
                  id="company"
                  name="company"
                  type="text" 
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Acme Inc."
                  className={fieldErrors.company ? "border-red-500" : ""}
                />
                {fieldErrors.company && (
                  <p className="text-xs text-red-500">{fieldErrors.company}</p>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                name="position"
                type="text" 
                value={formData.position}
                onChange={handleChange}
                placeholder="Software Engineer"
                className={fieldErrors.position ? "border-red-500" : ""}
              />
              {fieldErrors.position && (
                <p className="text-xs text-red-500">{fieldErrors.position}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                type="text" 
                value={formData.address}
                onChange={handleChange}
                placeholder="123 Main St, City"
                className={fieldErrors.address ? "border-red-500" : ""}
              />
              {fieldErrors.address && (
                <p className="text-xs text-red-500">{fieldErrors.address}</p>
              )}
            </div>
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Register'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col">
          <div className="text-sm text-center mt-2">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
