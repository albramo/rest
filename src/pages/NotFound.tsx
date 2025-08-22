import { Link } from "react-router-dom";
import { ChefHat, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-100 via-yellow-50 to-white px-4">
      <div className="text-center max-w-lg w-full bg-white/70 backdrop-blur-md rounded-2xl shadow-elegant border border-yellow-200 p-8 animate-fade-in">
        <div className="flex justify-center mb-4">
          <span className="inline-flex items-center justify-center bg-gradient-to-tr from-amber-300 to-yellow-400 rounded-full w-20 h-20 shadow-lg">
            <ChefHat className="h-12 w-12 text-primary drop-shadow" />
          </span>
        </div>
        <h1 className="font-heading text-5xl md:text-6xl font-bold mb-2 text-primary">404</h1>
        <Utensils className="mx-auto text-amber-400 mb-2 animate-bounce" />
        <p className="text-xl md:text-2xl text-gray-700 mb-6 font-semibold">Page Not Found</p>
        <p className="text-base text-gray-500 mb-8">Looks like you’re searching for a dish that’s not on our menu!<br/>You can return to the homepage or explore other sections.</p>
        <Link to="/">
          <Button variant="hero" size="lg" className="text-lg px-8 py-4">
            Back to Home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
