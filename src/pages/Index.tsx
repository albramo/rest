import Header from "@/components/Header";
import Hero from "@/components/Hero";
import MenuSection from "@/components/MenuSection";
import ReviewsSection from "@/components/ReviewsSection";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, QrCode, Clock, Truck } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-screen bg-background font-body">
      <Header />
      <main>
        <Hero />
        <MenuSection />
        <ReviewsSection />
        
        {/* Track Order Section */}
        <section id="track-order" className="py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-foreground mb-4">
                Track Your Order
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Stay updated on your order status from kitchen to delivery. 
                Enter your order code to see real-time progress.
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <Card className="shadow-lg">
                <CardHeader className="text-center">
                  <CardTitle className="flex items-center justify-center gap-2 text-2xl">
                    <Search className="h-6 w-6 text-primary" />
                    Order Tracking
                  </CardTitle>
                  <p className="text-muted-foreground">
                    Enter your 8-digit order code to track your order
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                    <input
                      type="text"
                      placeholder="Enter order code (e.g., ORD12345)"
                      className="flex-1 px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    <Link to="/track">
                      <Button className="bg-primary hover:bg-primary/90 px-6 w-full sm:w-auto">
                        Track Order
                      </Button>
                    </Link>
                  </div>
                  
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <QrCode className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="font-semibold mb-2">Unique Order Code</h3>
                      <p className="text-sm text-muted-foreground">
                        Every order gets a unique 8-digit code for easy tracking
                      </p>
                    </div>
                    
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Clock className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="font-semibold mb-2">Real-Time Updates</h3>
                      <p className="text-sm text-muted-foreground">
                        See your order progress from preparation to delivery
                      </p>
                    </div>
                    
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Truck className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="font-semibold mb-2">Delivery Tracking</h3>
                      <p className="text-sm text-muted-foreground">
                        Know exactly when your delicious meal will arrive
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;