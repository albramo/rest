import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Star, Quote, Users, Award, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Review {
  id: number;
  name: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
}

const reviews: Review[] = [
  {
    id: 1,
    name: "Sarah Johnson",
    rating: 5,
    comment: "Absolutely incredible experience! The ambiance, service, and food quality exceeded all expectations. The prime ribeye was cooked to perfection.",
    date: "2 days ago",
    verified: true
  },
  {
    id: 2,
    name: "Michael Chen",
    rating: 5,
    comment: "TasteHub has become our go-to spot for special occasions. Their attention to detail and culinary expertise is unmatched. Highly recommended!",
    date: "1 week ago",
    verified: true
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    rating: 5,
    comment: "The truffle pasta was divine! Every bite was a symphony of flavors. The staff was incredibly attentive and knowledgeable about the menu.",
    date: "2 weeks ago",
    verified: true
  }
];

const ReviewsSection = () => {
  const { toast } = useToast();
  const [newReview, setNewReview] = useState({
    name: "",
    rating: 5,
    comment: ""
  });

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newReview.name || !newReview.comment) {
      toast({
        title: "Missing Information",
        description: "Please fill in your name and review comment.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Review Submitted! ⭐",
      description: "Thank you for your feedback. Your review will be published after moderation.",
    });

    // Reset form
    setNewReview({
      name: "",
      rating: 5,
      comment: ""
    });
  };

  const renderStars = (rating: number, interactive: boolean = false) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating 
                ? 'text-primary fill-primary' 
                : 'text-gray-300'
            } ${interactive ? 'cursor-pointer hover:text-primary transition-colors' : ''}`}
            onClick={interactive ? () => setNewReview({ ...newReview, rating: star }) : undefined}
          />
        ))}
      </div>
    );
  };

  return (
    <section id="reviews" className="py-20 bg-subtle-gradient">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mb-4">
            What Our Guests Say
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Don't just take our word for it - hear from our satisfied customers
          </p>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 max-w-2xl mx-auto">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Star className="h-6 w-6 text-primary fill-primary mr-1" />
                <span className="text-3xl font-bold text-primary font-heading">5.0</span>
              </div>
              <p className="text-muted-foreground">Average Rating</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Users className="h-6 w-6 text-primary mr-1" />
                <span className="text-3xl font-bold text-primary font-heading">2000+</span>
              </div>
              <p className="text-muted-foreground">Happy Customers</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Award className="h-6 w-6 text-primary mr-1" />
                <span className="text-3xl font-bold text-primary font-heading">98%</span>
              </div>
              <p className="text-muted-foreground">Satisfaction Rate</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Reviews List */}
          <div className="lg:col-span-2 space-y-6">
            {reviews.map((review, index) => (
              <Card
                key={review.id}
                className="p-6 shadow-card-custom hover:shadow-food transition-all duration-300 animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-0">
                  <div className="flex items-start space-x-4">
                    {/* Avatar */}
                    <Avatar className="h-12 w-12 ring-2 ring-primary/20">
                      <AvatarFallback className="bg-hero-gradient text-white font-semibold">
                        {review.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1">
                      {/* Header */}
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h4 className="font-semibold text-foreground">{review.name}</h4>
                          <div className="flex items-center space-x-2">
                            {renderStars(review.rating)}
                            {review.verified && (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                                Verified Purchase
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-sm text-muted-foreground">{review.date}</span>
                      </div>

                      {/* Comment */}
                      <div className="relative">
                        <Quote className="absolute -top-2 -left-2 h-6 w-6 text-primary/30" />
                        <p className="text-muted-foreground leading-relaxed pl-6">
                          {review.comment}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="text-center">
              <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                Load More Reviews
              </Button>
            </div>
          </div>

          {/* Write Review Form */}
          <div className="lg:col-span-1">
            <Card className="p-6 shadow-card-custom sticky top-24">
              <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="h-5 w-5 text-primary" />
                <h3 className="font-heading text-xl font-semibold">Write a Review</h3>
              </div>

              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <Label htmlFor="reviewName">Your Name</Label>
                  <Input
                    id="reviewName"
                    value={newReview.name}
                    onChange={(e) => setNewReview({ ...newReview, name: e.target.value })}
                    placeholder="Enter your name"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Rating</Label>
                  <div className="mt-2">
                    {renderStars(newReview.rating, true)}
                  </div>
                </div>

                <div>
                  <Label htmlFor="reviewComment">Your Review</Label>
                  <Textarea
                    id="reviewComment"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    placeholder="Share your dining experience..."
                    rows={4}
                    className="mt-1"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-hero-gradient hover:shadow-elegant transition-all duration-300"
                >
                  Submit Review
                </Button>
              </form>

              {/* Trust Indicators */}
              <div className="mt-6 pt-6 border-t border-border">
                <div className="text-center text-sm text-muted-foreground">
                  <p className="mb-2">🔒 Your privacy is protected</p>
                  <p>Reviews are moderated for authenticity</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;