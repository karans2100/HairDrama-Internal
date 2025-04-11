import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useStore from "@/stores/authStore";
import { toast } from "sonner";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const login = useStore((state) => state.login);
  const error = useStore((state) => state.error);
  const user = useStore((state) => state.user);
  const token = useStore((state) => state.token);
  const [isLoading, setIsLoading] = useState(false);
  const [authRequest, setAuthRequest] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    // If token exists, redirect to /products
    if (token) {
      router.push("/products");
    }
  }, [token, router]);

  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    setAuthRequest((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: any) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      // Call login (this updates the token in the store)
      await login(authRequest.email, authRequest.password);

      // Then validate token & fetch user profile
      const isValid = await useStore.getState().validationToken();
      console.log("login-form", isValid);
      if (isValid) {
        router.push("/products");
      } else {
        console.log("Token invalid after login.");
      }
    } catch (err) {
      toast.error(`Login failed: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Login</CardTitle>
          <CardDescription />
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-3">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="m@hairdramacompany.com"
                  required
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-3">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  name="password"
                  required
                  onChange={handleInputChange}
                />
              </div>
              <div className="flex flex-col gap-3">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    isLoading || !authRequest.email || !authRequest.password
                  }
                >
                  {isLoading ? "Logging in..." : "Login"}
                </Button>
              </div>
              <a
                href="/users/forgot-password"
                className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
              >
                Forgot your password?
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
