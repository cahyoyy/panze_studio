import { useState, useEffect } from "react";
import { useAuth } from "@/context/authContext";
import { supabase } from "@/supabaseClient";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Music, MapPin, Settings, X, Check, Loader2, Mail, Phone, Building2, Briefcase, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";

type ProfileData = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  company: string | null;
  position: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ProfileData>>({});

  const fetchProfile = async () => {
    if (!user) return;

    try {
      console.log("Fetching profile for user ID:", user.id);
      
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Error fetching profile details:", error);
        console.log("Error code:", error.code);
        console.log("Error message:", error.message);
        throw error;
      }

      console.log("Profile data retrieved:", data);
      setProfile(data);
    } catch (error: any) {
      console.error("Error fetching profile:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handleEditSubmit = async () => {
    if (!user || !profile) return;

    try {
      setLoading(true);
      const { error } = await supabase
        .from("users")
        .update(editForm)
        .eq("id", user.id);

      if (error) throw error;

      // Update the profile state with the new values
      setProfile({ ...profile, ...editForm });
      toast("Profile updated successfully");
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast(`Failed to update profile: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      setIsUploading(true);
      
      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload the file
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // Update the user profile with the new avatar URL
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Update the profile state
      setProfile(profile => profile ? { ...profile, avatar_url: publicUrl } : null);
      setEditForm(form => ({ ...form, avatar_url: publicUrl }));

      toast("Avatar uploaded successfully");
    } catch (error: any) {
      console.error("Error uploading avatar:", error);
      toast(`Failed to upload avatar: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  if (loading && !profile) {
    return <ProfileSkeleton />;
  }

  if (error && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="p-6 max-w-md">
          <h2 className="text-xl font-bold mb-2">Error Loading Profile</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={() => fetchProfile()} className="mt-4">Retry</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between mb-6 px-4 md:px-6">
        <div>
          <h1 className="text-3xl font-bold">Profile</h1>
          <p className="text-muted-foreground">
            View and manage your profile details.
          </p>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button className="flex items-center gap-2">
              <Settings size={18} />
              <span>Edit Profile</span>
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-md overflow-y-auto p-6">
            <SheetHeader className="mb-2">
              <SheetTitle>Edit Profile</SheetTitle>
              <SheetDescription>
                Make changes to your profile information.
              </SheetDescription>
            </SheetHeader>
            <div className="py-4 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="avatar">Profile Picture</Label>
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-muted">
                    {isUploading ? (
                      <div className="w-full h-full flex items-center justify-center bg-muted">
                        <Loader2 className="animate-spin text-muted-foreground" />
                      </div>
                    ) : editForm.avatar_url || profile?.avatar_url ? (
                      <img 
                        src={editForm.avatar_url || profile?.avatar_url || ''} 
                        alt={profile?.full_name || 'Profile'} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                        {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                      </div>
                    )}
                  </div>
                  <Input
                    id="avatar"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={isUploading}
                    className="w-full max-w-xs"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  name="full_name"
                  value={(editForm.full_name !== undefined ? editForm.full_name : profile?.full_name) || ''}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  value={profile?.email || ''}
                  disabled
                  className="bg-muted/50"
                />
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={(editForm.phone !== undefined ? editForm.phone : profile?.phone) || ''}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <Input
                  id="company"
                  name="company"
                  value={(editForm.company !== undefined ? editForm.company : profile?.company) || ''}
                  onChange={handleChange}
                  placeholder="Enter your company name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="position">Position</Label>
                <Input
                  id="position"
                  name="position"
                  value={(editForm.position !== undefined ? editForm.position : profile?.position) || ''}
                  onChange={handleChange}
                  placeholder="Enter your job position"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  name="address"
                  value={(editForm.address !== undefined ? editForm.address : profile?.address) || ''}
                  onChange={handleChange}
                  placeholder="Enter your address"
                  rows={3}
                />
              </div>
            </div>
            <SheetFooter className="flex flex-row gap-3 sm:justify-end pt-4">
              <SheetClose asChild>
                <Button variant="outline" className="flex items-center gap-1">
                  <X size={16} />
                  <span>Cancel</span>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button onClick={handleEditSubmit} className="flex items-center gap-1">
                  <Check size={16} />
                  <span>Save Changes</span>
                </Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 md:px-6">
        {/* Left Column - Profile Photo & Basic Info */}
        <Card className="lg:col-span-4 p-6 flex flex-col items-center text-center">
          <div className="w-36 h-36 md:w-48 md:h-48 rounded-full overflow-hidden border-4 border-background mb-6">
            {profile?.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt={profile.full_name || 'Profile'} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-6xl font-light">
                {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </div>
            )}
          </div>

          <h2 className="text-2xl font-semibold mb-1">{profile?.full_name || 'User'}</h2>
          <Badge variant="secondary" className="mb-4">{profile?.position || 'No position set'}</Badge>

          <div className="w-full border-t border-border pt-4 mt-2">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Calendar size={16} />
              <span className="text-sm">Joined on</span>
            </div>
            <p className="font-medium mt-1">
              {profile?.created_at 
                ? new Date(profile.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })
                : 'N/A'}
            </p>
          </div>
        </Card>

        {/* Right Column - Profile Details */}
        <div className="lg:col-span-8 grid grid-cols-1 gap-6">
          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-6 pb-2 border-b">Account Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <Mail className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Email</p>
                  <p className="font-medium">{profile?.email || 'N/A'}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <Phone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Phone</p>
                  <p className="font-medium">{profile?.phone || 'Not provided'}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Company</p>
                  <p className="font-medium">{profile?.company || 'Not provided'}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <Briefcase className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Position</p>
                  <p className="font-medium">{profile?.position || 'Not provided'}</p>
                </div>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-6 pb-2 border-b">Additional Information</h3>
            
            <div className="grid grid-cols-1 gap-y-6">
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <MapPin className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Address</p>
                  <p className="font-medium">{profile?.address || 'Not provided'}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Last Updated</p>
                  <p className="font-medium">
                    {profile?.updated_at 
                      ? new Date(profile.updated_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between mb-6 px-4 md:px-6">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 md:px-6">
        <Card className="lg:col-span-4 p-6 flex flex-col items-center">
          <Skeleton className="w-36 h-36 md:w-48 md:h-48 rounded-full mb-6" />
          <Skeleton className="h-7 w-40 mb-2" />
          <Skeleton className="h-5 w-24 mb-4" />
          <Skeleton className="h-px w-full mb-4" />
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-6 w-40" />
        </Card>

        <div className="lg:col-span-8 grid grid-cols-1 gap-6">
          <Card className="p-6">
            <Skeleton className="h-7 w-48 mb-6" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24 mb-1" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          
          <Card className="p-6">
            <Skeleton className="h-7 w-56 mb-6" />
            
            <div className="grid grid-cols-1 gap-y-6">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24 mb-1" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

