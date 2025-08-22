import { useEffect, useState } from "react";
import { Menu, X, ChefHat, Phone, MapPin, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import CartSidebar from "./CartSidebar";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { state } = useCart();
  const [settings, setSettings] = useState<{ openingTime: number; closingTime: number } | null>(null);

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

  const navigation = [
    { name: "Home", href: "/#home" },
    { name: "Menu", href: "/#menu" },
    { name: "Reviews", href: "/#reviews" },
    { name: "Contact", href: "/#contact" },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border shadow-card-custom">
        {/* Top contact bar */}
        <div className="bg-hero-gradient text-primary-foreground py-2">
          <div className="container mx-auto px-4 flex flex-wrap justify-between items-center gap-2 text-xs sm:text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="hidden sm:flex items-center space-x-2">
                <MapPin className="h-4 w-4" />
                <span>500 Market Street, San Francisco, CA 94105</span>
              </div>
            </div>
            <div className="block">
              <span>
                {settings
                  ? `Open Daily: ${formatHour12(settings.openingTime)} - ${formatHour12(settings.closingTime)}`
                  : `Open Daily: 11:00 AM - 11:00 PM`}
              </span>
            </div>
          </div>
        </div>

        {/* Main navigation */}
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-2">
              <ChefHat className="h-8 w-8 text-primary" />
              <span className="font-heading text-2xl font-bold text-primary">
                TasteHub
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="text-foreground hover:text-primary transition-colors duration-300 font-medium"
                >
                  {item.name}
                </Link>
              ))}
              <Link to="/track" className="text-foreground hover:text-primary transition-colors duration-300 font-medium">
                Track Order
              </Link>
            </nav>

            {/* CTA Button & Cart */}
            <div className="hidden md:flex items-center space-x-4">
              <Button 
                variant="outline" 
                size="icon" 
                className="relative"
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingCart className="h-5 w-5" />
                {state.totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {state.totalItems > 99 ? "99+" : state.totalItems}
                  </span>
                )}
              </Button>
              <Link to="/reserve">
                <Button className="bg-hero-gradient hover:shadow-elegant transition-all duration-300">
                  Reserve Table
                </Button>
              </Link>
            </div>

            {/* Mobile actions: Cart + Menu */}
            <div className="md:hidden flex items-center gap-3">
              <Button 
                variant="outline" 
                size="icon" 
                className="relative"
                onClick={() => setIsCartOpen(true)}
                aria-label="Open cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {state.totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {state.totalItems > 99 ? "99+" : state.totalItems}
                  </span>
                )}
              </Button>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-foreground hover:text-primary transition-colors"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isMenuOpen && (
            <nav className="md:hidden mt-4 pb-4 border-t border-border pt-4">
              <div className="flex flex-col space-y-4">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className="text-foreground hover:text-primary transition-colors duration-300 font-medium py-2"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
                <Link to="/track" className="text-foreground hover:text-primary transition-colors duration-300 font-medium py-2" onClick={() => setIsMenuOpen(false)}>
                  Track Order
                </Link>
                {/* Cart moved out of dropdown on mobile */}
                <Link to="/reserve" onClick={() => setIsMenuOpen(false)}>
                  <Button className="bg-hero-gradient hover:shadow-elegant transition-all duration-300 mt-4">
                    Reserve Table
                  </Button>
                </Link>
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Cart Sidebar */}
      <CartSidebar isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      {/* Header spacer to offset fixed header height */}
      <div aria-hidden className="h-24 md:h-28"></div>
    </>
  );
};

export default Header;