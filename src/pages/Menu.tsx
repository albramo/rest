import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Leaf, Flame, Star, Plus } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import heroImage from "@/assets/hero-restaurant.jpg";

type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  rating?: number;
  prepTime?: string;
};

const fetchMenu = async (): Promise<MenuItem[]> => {
  const res = await fetch("/api/menu");
  if (!res.ok) throw new Error("Failed to load menu");
  return res.json();
};

const MenuPage = () => {
  const { data: menuItems = [] } = useQuery({ queryKey: ["menu"], queryFn: fetchMenu });
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const { addItem } = useCart();

  const categories = useMemo(() => {
    const set = new Set<string>(menuItems.map((m) => m.category).filter(Boolean) as string[]);
    return ["All", ...Array.from(set)];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All") return menuItems;
    return menuItems.filter((m) => m.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const handleAddToCart = (item: MenuItem) => {
    addItem({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      category: item.category,
    });
  };

  return (
    <div className="min-h-screen bg-background font-body">
      <Header />
      <section className="relative h-[40vh] min-h-[320px] w-full overflow-hidden">
        <img src={heroImage} alt="Restaurant ambience" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-background/70" />
        <div className="relative z-10 h-full flex items-center">
          <div className="container mx-auto px-4">
            <h1 className="font-heading text-5xl md:text-6xl font-extrabold text-primary-foreground drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
              Our Signature Menu
            </h1>
            <p className="mt-4 text-lg md:text-xl text-primary-foreground/90 max-w-2xl">
              Curated dishes crafted with the finest ingredients and elegant presentation
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 bg-subtle-gradient">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 animate-fade-in">
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {categories.map((category) => (
                <Button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  variant={category === selectedCategory ? "default" : "outline"}
                  className="rounded-full"
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredItems.map((item, index) => (
              <Card
                key={item.id}
                className="group overflow-hidden hover:shadow-food transition-all duration-500 bg-card border-0 shadow-card-custom animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="relative overflow-hidden aspect-[4/3]">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    {item.isVegetarian && (
                      <Badge className="bg-green-500 hover:bg-green-600 text-white">
                        <Leaf className="h-3 w-3 mr-1" />
                        Vegetarian
                      </Badge>
                    )}
                    {item.isSpicy && (
                      <Badge className="bg-red-500 hover:bg-red-600 text-white">
                        <Flame className="h-3 w-3 mr-1" />
                        Spicy
                      </Badge>
                    )}
                  </div>
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-background/90 text-foreground border-0">
                      <Star className="h-3 w-3 mr-1 fill-primary text-primary" />
                      {item.rating ?? 4.8}
                    </Badge>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <Badge variant="outline" className="bg-background/90 border-primary text-primary">
                      {item.category}
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-heading text-xl font-semibold text-foreground group-hover:text-primary transition-colors">{item.name}</h3>
                    <span className="text-2xl font-bold text-primary">${item.price.toFixed(2)}</span>
                  </div>

                  <p className="text-muted-foreground mb-4 leading-relaxed">{item.description}</p>

                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">Prep time: {item.prepTime ?? "15-20 min"}</div>
                    <Button
                      size="sm"
                      className="bg-hero-gradient hover:shadow-elegant transition-all duration-300 group/btn"
                      onClick={() => handleAddToCart(item)}
                    >
                      <Plus className="h-4 w-4 mr-2 group-hover/btn:rotate-90 transition-transform" />
                      Add to Cart
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default MenuPage;


