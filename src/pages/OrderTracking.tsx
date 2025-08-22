import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Clock, 
  CheckCircle, 
  Truck, 
  Utensils, 
  Home,
  ArrowLeft,
  Copy,
  QrCode
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'cancelled';
  orderType: string;
  notes?: string;
  createdAt: string;
  estimatedDelivery?: string;
}

const OrderTracking = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [searchCode, setSearchCode] = useState(orderCode || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Track order by code
  const trackOrder = async (code: string) => {
    if (!code.trim()) {
      toast.error("Please enter an order code");
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/orders/track/${code}`);
      if (response.ok) {
        const orderData = await response.json();
        setOrder(orderData);
        toast.success("Order found!");
      } else {
        setOrder(null);
        toast.error("Order not found. Please check your order code.");
      }
    } catch (error) {
      console.error("Tracking error:", error);
      toast.error("Failed to track order. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  // Search for order
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    trackOrder(searchCode);
  };

  // Copy order code to clipboard
  const copyOrderCode = () => {
    if (order?.orderCode) {
      navigator.clipboard.writeText(order.orderCode);
      toast.success("Order code copied to clipboard!");
    }
  };

  // Get status info
  const getStatusInfo = (status: string) => {
    const statusConfig = {
      pending: {
        label: "Order Received",
        icon: Clock,
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
        description: "Your order has been received and is being processed"
      },
      preparing: {
        label: "Preparing",
        icon: Utensils,
        color: "bg-blue-100 text-blue-800 border-blue-200",
        description: "Our chefs are preparing your delicious meal"
      },
      ready: {
        label: "Ready for Delivery",
        icon: CheckCircle,
        color: "bg-green-100 text-green-800 border-green-200",
        description: "Your order is ready and waiting for delivery"
      },
      delivering: {
        label: "On the Way",
        icon: Truck,
        color: "bg-purple-100 text-purple-800 border-purple-200",
        description: "Your order is on its way to you"
      },
      delivered: {
        label: "Delivered",
        icon: Home,
        color: "bg-emerald-100 text-emerald-800 border-emerald-200",
        description: "Your order has been delivered. Enjoy your meal!"
      },
      cancelled: {
        label: "Cancelled",
        icon: Clock,
        color: "bg-red-100 text-red-800 border-red-200",
        description: "This order has been cancelled"
      }
    };

    return statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
  };

  // Get progress percentage
  const getProgressPercentage = (status: string) => {
    const progressMap = {
      pending: 20,
      preparing: 40,
      ready: 60,
      delivering: 80,
      delivered: 100,
      cancelled: 0
    };
    return progressMap[status as keyof typeof progressMap] || 0;
  };

  // Auto-track if orderCode is provided
  useEffect(() => {
    if (orderCode) {
      trackOrder(orderCode);
    }
  }, [orderCode]);

  // Polling to auto-refresh order status every 5s when we have an order
  useEffect(() => {
    if (!order?.orderCode) return;
    const interval = setInterval(() => {
      trackOrder(order.orderCode);
    }, 5000);
    return () => clearInterval(interval);
  }, [order?.orderCode]);

  return (
    <div className="min-h-screen bg-background font-body">
      <Header />
      
      <div className="container mx-auto px-4 py-24">
        <div className="mb-8">
          <Button 
            variant="outline" 
            onClick={() => navigate("/")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          
          <h1 className="text-4xl font-bold text-foreground mb-2">Track Your Order</h1>
          <p className="text-muted-foreground">
            Enter your order code to track the progress of your delicious meal
          </p>
        </div>

        {/* Search Form */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              Track Order
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="orderCode" className="sr-only">Order Code</Label>
                <Input
                  id="orderCode"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Enter your 8-digit order code (e.g., ORD12345)"
                  className="text-lg"
                />
              </div>
              <Button 
                type="submit" 
                disabled={isSearching}
                className="bg-primary hover:bg-primary/90"
              >
                {isSearching ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    Track Order
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Order Details */}
        {order && (
          <div className="space-y-8">
            {/* Order Header */}
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl mb-2">
                      Order #{order.orderCode}
                    </CardTitle>
                    <p className="text-muted-foreground">
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-primary">
                      ${order.totalAmount.toFixed(2)}
                    </div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-primary" />
                    <span className="font-medium">Order Code:</span>
                    <Badge variant="outline" className="text-lg font-mono">
                      {order.orderCode}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyOrderCode}
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    Copy Code
                  </Button>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-2">Customer Information</h4>
                    <div className="space-y-1 text-sm">
                      <p><strong>Name:</strong> {order.customerName}</p>
                      <p><strong>Phone:</strong> {order.customerPhone}</p>
                      <p><strong>Address:</strong> {order.customerAddress}</p>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Order Details</h4>
                    <div className="space-y-1 text-sm">
                      <p><strong>Type:</strong> {order.orderType}</p>
                      <p><strong>Items:</strong> {order.items.length} items</p>
                      {order.notes && (
                        <p><strong>Notes:</strong> {order.notes}</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Progress */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Order Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Progress Bar */}
                <div className="mb-6">
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>Order Placed</span>
                    <span>100% Complete</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-primary h-3 rounded-full transition-all duration-500"
                      style={{ width: `${getProgressPercentage(order.status)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Status Steps */}
                <div className="space-y-4">
                  {['pending', 'preparing', 'ready', 'delivering', 'delivered'].map((step, index) => {
                    const stepInfo = getStatusInfo(step);
                    const StepIcon = stepInfo.icon;
                    const isActive = step === order.status;
                    const isCompleted = ['pending', 'preparing', 'ready', 'delivering', 'delivered'].indexOf(step) <= ['pending', 'preparing', 'ready', 'delivering', 'delivered'].indexOf(order.status);
                    
                    return (
                      <div key={step} className="flex items-start gap-4">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                          isCompleted 
                            ? 'bg-primary text-white' 
                            : 'bg-gray-200 text-gray-500'
                        }`}>
                          <StepIcon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className={`font-medium ${
                              isActive ? 'text-primary' : 'text-foreground'
                            }`}>
                              {stepInfo.label}
                            </h4>
                            {isActive && (
                              <Badge className={stepInfo.color}>
                                Current Status
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {stepInfo.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Order Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {order.items.map((item, index) => (
                    <div key={item.id ?? `${item.name}-${index}`} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium">{item.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          Quantity: {item.quantity}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-primary">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                        <p className="text-xs text-muted-foreground">
                          ${item.price.toFixed(2)} each
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Estimated Delivery */}
            {order.estimatedDelivery && (
              <Card className="shadow-lg">
                <CardContent className="pt-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-blue-800 mb-2">
                      <Truck className="h-5 w-5" />
                      <span className="font-medium">Estimated Delivery</span>
                    </div>
                    <p className="text-blue-700">
                      Your order is expected to arrive by <strong>{order.estimatedDelivery}</strong>
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* No Order Found */}
        {order === null && searchCode && !isSearching && (
          <Card className="shadow-lg">
            <CardContent className="pt-6 text-center">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold mb-2">Order Not Found</h3>
              <p className="text-muted-foreground mb-4">
                We couldn't find an order with the code "{searchCode}". 
                Please check your order code and try again.
              </p>
              <div className="text-sm text-muted-foreground">
                <p>• Make sure you entered the correct 8-digit order code</p>
                <p>• Order codes are case-sensitive</p>
                <p>• If you just placed your order, please wait a few minutes</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      
      <Footer />
    </div>
  );
};

export default OrderTracking;

