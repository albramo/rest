import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Award, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-restaurant.jpg";
import heroDish from "@/assets/food.png";

const Hero = () => {
  const [years, setYears] = useState(0);
  const [dishes, setDishes] = useState(0);
  const [rating, setRating] = useState(0);

  useEffect(() => {
    const animate = (setter: (v: number) => void, target: number, duration = 800) => {
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        setter(Math.round(target * p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    animate(setYears, 15);
    animate(setDishes, 50);
    animate(setRating, 5);
  }, []);

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-visible">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src={heroImage}
          alt="TasteHub Restaurant Interior"
          className="w-full h-full object-cover scale-105 blur-[1px]"
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 container mx-auto px-4 py-32">
        <div className="grid items-center gap-10 md:grid-cols-2">
          {/* Text Block */}
          <div className="max-w-2xl animate-fade-in bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 md:p-8">
            {/* Rating Badge */}
            <div className="inline-flex items-center space-x-2 bg-background/90 backdrop-blur-sm rounded-full px-4 py-2 mb-6">
              <div className="flex items-center space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                ))}
              </div>
              <span className="text-sm font-medium">5.0 • 2000+ Reviews</span>
            </div>

            <h1 className="font-heading text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-wide md:tracking-wider">
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                Exquisite
              </span>
              <br />
              <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">
                Culinary
              </span>
              <br />
              <span className="text-background">Experience</span>
            </h1>

            <p className="text-xl md:text-2xl text-background/90 mb-8 leading-relaxed max-w-xl">
              Discover the perfect harmony of flavors, crafted with passion and served with elegance. Welcome to TasteHub.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Button
                size="lg"
                className="relative overflow-hidden bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400 text-foreground hover:brightness-110 hover:scale-105 transition-all duration-300 text-lg px-8 py-6 group shadow-[0_10px_30px_rgba(251,191,36,0.35)] rounded-2xl"
              >
                View Our Menu
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                <span className="pointer-events-none absolute inset-y-0 -left-16 w-16 rotate-12 bg-gradient-to-r from-white/10 to-white/40 opacity-0 group-hover:opacity-100 translate-x-0 group-hover:translate-x-[280%] transition-all duration-700" />
              </Button>
              <Link to="/reserve">
                <Button
                  size="lg"
                  className="bg-hero-gradient text-primary-foreground hover:shadow-elegant hover:brightness-110 transition-all duration-300 text-lg px-8 py-6 rounded-2xl group"
                >
                  Reserve Table
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-background/20">
              <div className="text-center animate-fade-in">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Award className="h-5 w-5 text-amber-300" />
                  <div className="text-3xl font-bold text-amber-300 font-heading">{years}+</div>
                </div>
                <div className="text-background/80">Years Experience</div>
              </div>
              <div className="text-center animate-fade-in" style={{ animationDelay: "120ms" }}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Utensils className="h-5 w-5 text-amber-300" />
                  <div className="text-3xl font-bold text-amber-300 font-heading">{dishes}+</div>
                </div>
                <div className="text-background/80">Signature Dishes</div>
              </div>
              <div className="text-center animate-fade-in" style={{ animationDelay: "220ms" }}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Star className="h-5 w-5 text-amber-300 fill-amber-300" />
                  <div className="text-3xl font-bold text-amber-300 font-heading">{rating}★</div>
                </div>
                <div className="text-background/80">Rating</div>
              </div>
            </div>
          </div>

          {/* Dish image moved to absolute overlay at section level */}
        </div>
      </div>

      {/* Absolute dish overlay at the end of hero (spills into next section) */}
      <div className="pointer-events-none absolute right-0 md:right-[-24px] bottom-[-28vh] z-40 hidden md:block">
        <div className="absolute -z-10 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] lg:w-[720px] lg:h-[720px] rounded-full blur-2xl opacity-70 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.70),rgba(0,0,0,0.45)_45%,transparent_70%)]" />
        <img
          src={heroDish}
          alt="Signature steak dish"
          className="relative w-[520px] h-[620px] lg:w-[740px] lg:h-[880px] object-contain select-none"
        />
      </div>

      
    </section>
  );
};

export default Hero;