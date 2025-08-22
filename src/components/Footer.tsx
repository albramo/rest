import { ChefHat, MapPin, Phone, Mail, Clock, Facebook, Instagram, Twitter, Youtube, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const Footer = () => {
  const [settings, setSettings] = useState<{ openingTime: number; closingTime: number } | null>(null);
  const [email, setEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) setSettings(await res.json());
      } catch {}
    })();
  }, []);

  const formatHour12 = (h: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    let d = h;
    if (d === 0) d = 12; else if (d > 12) d = d - 12;
    return `${d}:00 ${ampm}`;
  };

  const isOpenNow = useMemo(() => {
    if (!settings) return null;
    const now = new Date();
    const currentHour = now.getHours();
    const open = settings.openingTime;
    const close = settings.closingTime;
    if (open === close) return false; // degenerate
    if (open < close) {
      return currentHour >= open && currentHour < close;
    }
    // overnight schedule e.g., 18 -> 2
    return currentHour >= open || currentHour < close;
  }, [settings]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error("Please enter a valid email address");
      return;
    }
    
    setIsSubscribing(true);
    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      if (response.ok) {
        toast.success("Successfully subscribed to our newsletter!");
        setEmail("");
      } else {
        const error = await response.json();
        toast.error(error.message || "Failed to subscribe");
      }
    } catch (error) {
      toast.error("Failed to subscribe. Please try again.");
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="bg-foreground text-background">
      {/* Newsletter Section */}
      <div className="bg-hero-gradient py-12">
        <div className="container mx-auto px-4 text-center">
          <h3 className="font-heading text-2xl md:text-3xl font-bold mb-2">
            Stay Updated with TasteHub
          </h3>
          <p className="text-background/90 mb-6">
            Get the latest updates on new dishes, special offers, and exclusive events
          </p>
          
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <Input
              type="email"
              placeholder="Enter your email"
              className="bg-background text-foreground border-0"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button 
              type="submit" 
              variant="secondary" 
              className="whitespace-nowrap"
              disabled={isSubscribing}
            >
              {isSubscribing ? "Subscribing..." : "Subscribe"}
            </Button>
          </form>
        </div>
      </div>

      {/* Main Footer */}
      <div className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Brand & Contact */}
            <div className="lg:col-span-1">
              <div className="flex items-center space-x-2 mb-6">
                <ChefHat className="h-8 w-8 text-primary" />
                <span className="font-heading text-2xl font-bold text-primary">
                  TasteHub
                </span>
              </div>
              
              <p className="text-background/80 mb-6 leading-relaxed">
                Where culinary passion meets exceptional service. Experience the finest in gourmet dining.
              </p>

              {/* Contact Info */}
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <MapPin className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-background/80">123 Gourmet Street, Food District, NY 10001</span>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-background/80">+1 (555) 123-4567</span>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-background/80">hello@tastehub.com</span>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-heading text-lg font-semibold mb-4 text-primary">
                Quick Links
              </h4>
              <nav className="space-y-2">
                {[
                  { name: "Home", href: "#home" },
                  { name: "Menu", href: "#menu" },
                  { name: "Reviews", href: "#reviews" },
                  { name: "Reservations", href: "#contact" },
                  { name: "About Us", href: "#about" },
                  { name: "Track Order", href: "/track" },
                ].map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    className="block text-background/80 hover:text-primary transition-colors duration-200"
                  >
                    {link.name}
                  </a>
                ))}
              </nav>
            </div>

            {/* Hours & Social */}
            <div>
              <h4 className="font-heading text-lg font-semibold mb-4 text-primary">
                Opening Hours
              </h4>
              
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-background/80">Open Daily</span>
                  <span className="text-background">
                    {settings ? `${formatHour12(settings.openingTime)} - ${formatHour12(settings.closingTime)}` : '11:00 AM - 11:00 PM'}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2 mb-4">
                <Clock className="h-5 w-5 text-primary" />
                {isOpenNow === null ? (
                  <span className="text-primary font-medium">Loading hours…</span>
                ) : isOpenNow ? (
                  <span className="text-green-400 font-medium inline-flex items-center"><Check className="h-4 w-4 mr-1"/> Open Now</span>
                ) : (
                  <span className="text-red-400 font-medium inline-flex items-center"><X className="h-4 w-4 mr-1"/> Closed Now</span>
                )}
              </div>

              {/* Social Media */}
              <h5 className="font-semibold mb-3 text-background">Follow Us</h5>
              <div className="flex space-x-3">
                {[
                  { icon: Facebook, href: "#", name: "facebook" },
                  { icon: Instagram, href: "#", name: "instagram" },
                  { icon: Twitter, href: "#", name: "twitter" },
                  { icon: Youtube, href: "#", name: "youtube" },
                ].map(({ icon: Icon, href, name }) => (
                  <a
                    key={name}
                    href={href}
                    className="bg-background/10 p-2 rounded-full hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-background/20 py-6">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="text-background/60 text-sm">
              © 2024 TasteHub Restaurant. All rights reserved.
            </div>
            
            <div className="flex space-x-6 text-sm">
              <a key="privacy" href="#" className="text-background/60 hover:text-primary transition-colors">
                Privacy Policy
              </a>
              <a key="terms" href="#" className="text-background/60 hover:text-primary transition-colors">
                Terms of Service
              </a>
              <a key="cookies" href="#" className="text-background/60 hover:text-primary transition-colors">
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;