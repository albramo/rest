import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Leaf, Flame, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";

interface MenuItem {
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
  isFeatured?: boolean;
}

const fetchFeaturedMenu = async (): Promise<MenuItem[]> => {
  const res = await fetch("/api/menu/featured");
  if (!res.ok) throw new Error("Failed to load featured menu");
  const data = await res.json();
  return data;
};

const MenuSection = () => {
  const { data: featuredItems = [], isLoading, error } = useQuery({ 
    queryKey: ["featured-menu"], 
    queryFn: fetchFeaturedMenu,
    refetchOnWindowFocus: true
  });
  
  const { addItem } = useCart();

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
    <section id="menu" className="py-20 bg-subtle-gradient">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mb-4">
            Our Signature Menu
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our most popular and chef-recommended dishes, crafted with the finest ingredients
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading featured menu...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
              <p className="text-red-800 font-medium">Failed to load featured menu</p>
              <p className="text-red-600 text-sm mt-2">{error.message}</p>
            </div>
          </div>
        )}

        {/* Featured Menu Grid */}
        {featuredItems && featuredItems.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredItems.map((item, index) => (
              <Card
                key={item.id}
                className="group overflow-hidden hover:shadow-food transition-all duration-500 bg-card border-0 shadow-card-custom animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Image */}
                <div className="relative overflow-hidden aspect-[4/3]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  
                  {/* Featured Badge */}
                  <div className="absolute top-4 left-4">
                    <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-0">
                      Featured
                    </Badge>
                  </div>
                  
                  {/* Badges */}
                  <div className="absolute top-4 right-4 flex gap-2">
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

                  {/* Rating */}
                  <div className="absolute bottom-4 right-4">
                    <Badge className="bg-background/90 text-foreground border-0">
                      <Star className="h-3 w-3 mr-1 fill-primary text-primary" />
                      {item.rating ?? 4.8}
                    </Badge>
                  </div>

                  {/* Category */}
                  <div className="absolute bottom-4 left-4">
                    <Badge variant="outline" className="bg-background/90 border-primary text-primary">
                      {item.category}
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-heading text-xl font-semibold text-foreground group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                    <span className="text-2xl font-bold text-primary">
                      ${item.price.toFixed(2)}
                    </span>
                  </div>

                  <p className="text-muted-foreground mb-4 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Prep time: {item.prepTime ?? "15-20 min"}
                    </div>
                    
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
        ) : !isLoading && !error ? (
          <div className="text-center py-12">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 max-w-md mx-auto">
              <p className="text-yellow-800 font-medium">No Featured Items Found</p>
              <p className="text-yellow-600 text-sm mt-2">
                Please add some featured menu items in the admin panel.
              </p>
            </div>
          </div>
        ) : null}

        {/* View Full Menu CTA */}
        <div className="text-center mt-12">
          <Link to="/menu">
            <Button
              size="lg"
              variant="outline"
              className="border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300"
            >
              View Full Menu
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default MenuSection;