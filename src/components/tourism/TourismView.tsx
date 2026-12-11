import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Users, 
  MapPin, 
  Car, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  DollarSign, 
  Printer, 
  ArrowRight, 
  Sparkles, 
  UserCheck, 
  ShieldCheck, 
  Briefcase,
  X,
  Edit2,
  Trash2,
  Globe,
  Building,
  Plane,
  Download,
  Utensils,
  CreditCard,
  Check
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { TourBooking, TourPackage, TourVehicle, TourGuide, BookingStatus } from '../../types/accounting';
import { exportTourVoucherPdf, printHtmlDocument, exportAiItineraryPdf } from '../../utils/printPdfUtils';

export const TourismView: React.FC = () => {
  const { 
    tourBookings, 
    addTourBooking, 
    updateTourBooking, 
    deleteTourBooking, 
    createInvoiceFromBooking,
    tourPackages,
    addTourPackage,
    updateTourPackage,
    deleteTourPackage,
    tourVehicles,
    addTourVehicle,
    updateTourVehicle,
    deleteTourVehicle,
    tourGuides,
    addTourGuide,
    updateTourGuide,
    deleteTourGuide,
    formatMoney,
    formatMoneyWithCurrency,
    company
  } = useAccounting();

  const [activeSubTab, setActiveSubTab] = useState<'bookings' | 'itinerary' | 'guide_payments' | 'hotel_payments' | 'food_payments' | 'packages' | 'fleet' | 'guides'>('bookings');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<TourBooking | null>(null);

  const [isNewPackageOpen, setIsNewPackageOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<TourPackage | null>(null);

  const [isNewVehicleOpen, setIsNewVehicleOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<TourVehicle | null>(null);

  const [isNewGuideOpen, setIsNewGuideOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<TourGuide | null>(null);

  const [voucherBooking, setVoucherBooking] = useState<TourBooking | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    type: 'booking' | 'package' | 'vehicle' | 'guide';
    id: string;
    label: string;
  } | null>(null);
  const [payableModal, setPayableModal] = useState<'guide' | 'hotel' | 'food' | null>(null);
  const [payableForm, setPayableForm] = useState({ name: '', amount: '100', tourRef: 'HTT-BKG-001' });

  // Guide Payments state - pristine, clean, saved to localStorage
  const [guidePaymentsList, setGuidePaymentsList] = useState<Array<{
    id: string;
    guideName: string;
    tourRef: string;
    daysCount: number;
    ratePerDay: number;
    totalAmount: number;
    status: 'Waiting Payment' | 'Paid';
    dueDate: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('htt_guide_payments_clean');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Hotel Payments state - pristine, clean, saved to localStorage
  const [hotelPaymentsList, setHotelPaymentsList] = useState<Array<{
    id: string;
    hotelName: string;
    tourRef: string;
    roomType: string;
    nights: number;
    totalAmount: number;
    status: 'Waiting Payment' | 'Paid';
    dueDate: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('htt_hotel_payments_clean');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Food & Meals Payments state - pristine, clean, saved to localStorage
  const [foodPaymentsList, setFoodPaymentsList] = useState<Array<{
    id: string;
    restaurantName: string;
    tourRef: string;
    mealType: string;
    paxCount: number;
    totalAmount: number;
    status: 'Paid' | 'Pending';
    date: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('htt_food_payments_clean');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync payments to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('htt_guide_payments_clean', JSON.stringify(guidePaymentsList));
    } catch {}
  }, [guidePaymentsList]);

  useEffect(() => {
    try {
      localStorage.setItem('htt_hotel_payments_clean', JSON.stringify(hotelPaymentsList));
    } catch {}
  }, [hotelPaymentsList]);

  useEffect(() => {
    try {
      localStorage.setItem('htt_food_payments_clean', JSON.stringify(foodPaymentsList));
    } catch {}
  }, [foodPaymentsList]);

  // Itinerary Builder State - clean slate, 0 demo data
  const [itineraryBuilder, setItineraryBuilder] = useState({
    tourName: '',
    clientName: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    pax: 1,
    selectedHotels: '',
    selectedVehicle: '',
    selectedGuide: '',
    selectedMeals: '',
    attractionsIncluded: '',
    hotelCost: 0,
    transportCost: 0,
    guideCost: 0,
    foodCost: 0,
    attractionTickets: 0,
    markupPercentage: 0
  });

  // AI Itinerary Summary Generator state
  const [isAiItineraryModalOpen, setIsAiItineraryModalOpen] = useState(false);
  const [generatingAiItinerary, setGeneratingAiItinerary] = useState(false);
  const [aiItineraryResult, setAiItineraryResult] = useState<any>(null);

  const handleGenerateAiItinerary = async (pkg: TourPackage) => {
    setGeneratingAiItinerary(true);
    setIsAiItineraryModalOpen(true);
    setAiItineraryResult(null);
    try {
      const res = await fetch('/api/ai/generate-itinerary-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: pkg.title,
          destination: 'Sri Lanka',
          durationDays: pkg.duration,
          highlights: pkg.highlights,
          description: pkg.description,
          basePriceUSD: pkg.basePriceUSD,
          basePriceLKR: pkg.basePriceLKR,
          inclusions: pkg.includedServices,
          exclusions: [],
        }),
      });
      if (!res.ok) throw new Error('Failed to generate AI itinerary');
      const data = await res.json();
      setAiItineraryResult(data);
    } catch (err: any) {
      showToast(err.message || 'Error generating AI itinerary');
      setIsAiItineraryModalOpen(false);
    } finally {
      setGeneratingAiItinerary(false);
    }
  };

  // New Booking Form State - clean slate, 0 demo data
  const [newBooking, setNewBooking] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    nationality: '',
    passportNumber: '',
    tourPackageName: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    numberOfAdults: 1,
    numberOfChildren: 0,
    assignedDriver: '',
    assignedVehicle: '',
    assignedGuide: '',
    hotelItinerary: '',
    specialRequests: '',
    totalAmount: 0,
    depositPaid: 0,
    currency: 'USD',
    status: 'confirmed' as BookingStatus,
  });

  // New Package Form State - clean slate
  const [newPackage, setNewPackage] = useState({
    code: `HTT-PKG-${Date.now().toString().slice(-4)}`,
    title: '',
    duration: '',
    description: '',
    highlights: '',
    recommendedVehicle: '',
    basePriceUSD: 0,
    basePriceLKR: 0,
    itinerarySummary: '',
    includedServices: '',
  });

  // New Vehicle Form State - clean slate
  const [newVehicle, setNewVehicle] = useState({
    model: '',
    plateNumber: '',
    category: 'Luxury Van' as const,
    capacityPax: 4,
    assignedDriverName: '',
    status: 'Available' as const,
  });

  // New Guide Form State - clean slate
  const [newGuide, setNewGuide] = useState({
    name: '',
    contact: '',
    languages: 'English',
    licenseNumber: '',
    status: 'Available' as const,
  });

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const showError = (msg: string) => {
    setErrorToast(msg);
    setTimeout(() => setErrorToast(null), 4500);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'booking') {
      deleteTourBooking(pendingDelete.id);
      showToast('Tour booking deleted.');
    } else if (pendingDelete.type === 'package') {
      deleteTourPackage(pendingDelete.id);
      showToast('Tour package deleted.');
    } else if (pendingDelete.type === 'vehicle') {
      deleteTourVehicle(pendingDelete.id);
      showToast('Vehicle deleted from fleet.');
    } else if (pendingDelete.type === 'guide') {
      deleteTourGuide(pendingDelete.id);
      showToast('Guide removed from roster.');
    }
    setPendingDelete(null);
  };

  const openPayableModal = (kind: 'guide' | 'hotel' | 'food') => {
    const defaultAmount = kind === 'hotel' ? '200' : kind === 'food' ? '50' : '100';
    setPayableForm({ name: '', amount: defaultAmount, tourRef: 'HTT-BKG-001' });
    setPayableModal(kind);
  };

  const handlePayableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = payableForm.name.trim();
    const amt = parseFloat(payableForm.amount) || 0;
    const tourRef = payableForm.tourRef.trim() || 'HTT-BKG-001';
    if (!trimmedName || !payableModal) {
      showError('Please enter a name for the payable record.');
      return;
    }

    if (payableModal === 'guide') {
      setGuidePaymentsList(prev => [
        ...prev,
        {
          id: `GP-${Date.now().toString().slice(-4)}`,
          guideName: trimmedName,
          tourRef,
          daysCount: 1,
          ratePerDay: amt,
          totalAmount: amt,
          status: 'Waiting Payment',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        },
      ]);
      showToast('Added guide payment record.');
    } else if (payableModal === 'hotel') {
      setHotelPaymentsList(prev => [
        ...prev,
        {
          id: `HP-${Date.now().toString().slice(-4)}`,
          hotelName: trimmedName,
          tourRef,
          roomType: 'Standard Room',
          nights: 1,
          totalAmount: amt,
          status: 'Waiting Payment',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        },
      ]);
      showToast('Added hotel payment payable.');
    } else if (payableModal === 'food') {
      setFoodPaymentsList(prev => [
        ...prev,
        {
          id: `FP-${Date.now().toString().slice(-4)}`,
          restaurantName: trimmedName,
          tourRef,
          mealType: 'Meal Service',
          paxCount: 2,
          totalAmount: amt,
          status: 'Pending',
          date: new Date().toISOString().split('T')[0],
        },
      ]);
      showToast('Added food payment expense.');
    }
    setPayableModal(null);
  };

  // Filtered Bookings
  const filteredBookings = tourBookings.filter(b => {
    const matchesSearch = 
      b.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.bookingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.tourPackageName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.nationality.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Metrics
  const totalTouristsCount = tourBookings.reduce((sum, b) => sum + (b.totalPax || 1), 0);
  const activeBookingsCount = tourBookings.filter(b => b.status === 'confirmed' || b.status === 'in-progress').length;
  const totalBookedRevenue = tourBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalDepositCollected = tourBookings.reduce((sum, b) => sum + (b.depositPaid || 0), 0);

  // Waiting Payments Totals
  const waitingGuidePaymentsTotal = guidePaymentsList
    .filter(g => g.status === 'Waiting Payment')
    .reduce((sum, g) => sum + g.totalAmount, 0);

  const waitingHotelPaymentsTotal = hotelPaymentsList
    .filter(h => h.status === 'Waiting Payment')
    .reduce((sum, h) => sum + h.totalAmount, 0);

  const totalFoodExpensesSum = foodPaymentsList.reduce((sum, f) => sum + f.totalAmount, 0);

  // Calculated Itinerary Total Price
  const totalItineraryCost = itineraryBuilder.hotelCost + itineraryBuilder.transportCost + itineraryBuilder.guideCost + itineraryBuilder.foodCost + itineraryBuilder.attractionTickets;
  const calculatedItineraryPrice = Math.round(totalItineraryCost * (1 + itineraryBuilder.markupPercentage / 100));

  const handleGenerateInvoiceFromItinerary = () => {
    if (!itineraryBuilder.clientName) {
      showError('Please enter client/tourist name for the itinerary invoice.');
      return;
    }
    const createdBooking = addTourBooking({
      customerName: itineraryBuilder.clientName,
      customerEmail: 'tourist@hansanatours.lk',
      customerPhone: '',
      nationality: 'International Guest',
      passportNumber: '',
      tourPackageName: itineraryBuilder.tourName || 'Custom Tour',
      startDate: itineraryBuilder.startDate,
      endDate: itineraryBuilder.endDate,
      totalPax: itineraryBuilder.pax,
      numberOfAdults: itineraryBuilder.pax,
      numberOfChildren: 0,
      assignedDriver: '',
      assignedVehicle: itineraryBuilder.selectedVehicle,
      assignedGuide: itineraryBuilder.selectedGuide,
      hotelItinerary: itineraryBuilder.selectedHotels,
      specialRequests: `Attractions: ${itineraryBuilder.attractionsIncluded}`,
      totalAmount: calculatedItineraryPrice,
      depositPaid: Math.round(calculatedItineraryPrice * 0.3),
      currency: 'USD',
      status: 'confirmed'
    });

    try {
      const inv = createInvoiceFromBooking(createdBooking.id);
      showToast(`Itinerary calculated ($${calculatedItineraryPrice}) & Invoice #${inv.invoiceNumber} generated successfully!`);
      setActiveSubTab('bookings');
    } catch (err: any) {
      showError(err?.message || 'Failed to generate invoice');
    }
  };

  const handlePrintItinerary = () => {
    let htmlContent = `
      <table class="header-table">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address}</div>
            <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber} · Tel: ${company.phone}</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">TOUR ITINERARY</div>
            <div class="doc-meta">Quotation & Proposal</div>
            <div class="doc-meta">Date: ${new Date().toLocaleDateString()}</div>
          </td>
        </tr>
      </table>

      <div class="meta-box">
        <table style="width: 100%;">
          <tr>
            <td style="width: 50%; vertical-align: top;">
              <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Client / Traveler:</div>
              <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-top: 2px;">${itineraryBuilder.clientName || 'Valued Guest'}</div>
              <div style="font-size: 11px; color: #475569;">${itineraryBuilder.pax} Passenger(s)</div>
            </td>
            <td style="width: 50%; vertical-align: top; text-align: right;">
              <div style="font-size: 14px; font-weight: bold; color: #059669;">${itineraryBuilder.tourName || 'Customized Sri Lanka Tour'}</div>
              <div style="font-size: 11px; color: #475569; margin-top: 2px;"><b>Dates:</b> ${itineraryBuilder.startDate} to ${itineraryBuilder.endDate}</div>
            </td>
          </tr>
        </table>
      </div>

      <div style="font-size: 13px; font-weight: bold; margin-bottom: 10px; color: #0f172a;">TOUR SERVICES & ITINERARY DETAILS</div>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 180px;">Service Component</th>
            <th>Arrangements & Package Inclusions</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Hotels & Accommodation</b></td>
            <td>${itineraryBuilder.selectedHotels || 'Selected 4-star / boutique hotels'}</td>
          </tr>
          <tr>
            <td><b>Chauffeur & Fleet Transfer</b></td>
            <td>${itineraryBuilder.selectedVehicle || 'Private air-conditioned tour vehicle with dedicated chauffeur'}</td>
          </tr>
          <tr>
            <td><b>Tourist Guide Service</b></td>
            <td>${itineraryBuilder.selectedGuide || 'Authorized government licensed tourist guide'}</td>
          </tr>
          ${itineraryBuilder.attractionsIncluded ? `
          <tr>
            <td><b>Attractions & Excursions</b></td>
            <td>${itineraryBuilder.attractionsIncluded}</td>
          </tr>` : ''}
          ${itineraryBuilder.selectedMeals ? `
          <tr>
            <td><b>Meals & Catering Plan</b></td>
            <td>${itineraryBuilder.selectedMeals}</td>
          </tr>` : ''}
        </tbody>
      </table>

      <table class="totals-area">
        <tr class="grand-total-row">
          <td>Total Tour Package Price:</td>
          <td style="text-align: right;">$${calculatedItineraryPrice.toLocaleString()}</td>
        </tr>
      </table>

      <div class="footer-note">
        <b>Includes:</b> Luxury Air-Conditioned Vehicle, Experienced Chauffeur Guide, Hotel Stays, Government Taxes & Fuel.<br/>
        Hansana Tours and Travels Pvt Ltd · Authorized Tour Operator
      </div>
    `;

    printHtmlDocument(`Itinerary - ${itineraryBuilder.tourName || 'Tour Proposal'}`, htmlContent);
  };

  const handleCreateBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBooking.customerName) return;

    const totalPax = (Number(newBooking.numberOfAdults) || 1) + (Number(newBooking.numberOfChildren) || 0);

    const created = addTourBooking({
      ...newBooking,
      totalPax,
      numberOfAdults: Number(newBooking.numberOfAdults) || 1,
      numberOfChildren: Number(newBooking.numberOfChildren) || 0,
      totalAmount: Number(newBooking.totalAmount) || 0,
      depositPaid: Number(newBooking.depositPaid) || 0,
    });

    setIsNewBookingOpen(false);
    setNewBooking({
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      nationality: '',
      passportNumber: '',
      tourPackageName: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      numberOfAdults: 1,
      numberOfChildren: 0,
      assignedDriver: '',
      assignedVehicle: '',
      assignedGuide: '',
      hotelItinerary: '',
      specialRequests: '',
      totalAmount: 0,
      depositPaid: 0,
      currency: 'USD',
      status: 'confirmed',
    });
    showToast(`Tour booking #${created.bookingNumber} created successfully!`);
  };

  const handleUpdateBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    const totalPax = (Number(editingBooking.numberOfAdults) || 1) + (Number(editingBooking.numberOfChildren) || 0);
    updateTourBooking(editingBooking.id, {
      ...editingBooking,
      totalPax,
      numberOfAdults: Number(editingBooking.numberOfAdults) || 1,
      numberOfChildren: Number(editingBooking.numberOfChildren) || 0,
      totalAmount: Number(editingBooking.totalAmount) || 0,
      depositPaid: Number(editingBooking.depositPaid) || 0,
    });
    setEditingBooking(null);
    showToast(`Tour booking #${editingBooking.bookingNumber} updated successfully!`);
  };

  const handleGenerateInvoice = (bookingId: string) => {
    try {
      const inv = createInvoiceFromBooking(bookingId);
      showToast(`Invoice #${inv.invoiceNumber} generated directly from booking!`);
    } catch (err: any) {
      showError(err?.message || 'Failed to generate invoice');
    }
  };

  const handlePrintVoucher = (booking: TourBooking) => {
    const balanceDue = Math.max(0, booking.totalAmount - booking.depositPaid);
    const htmlContent = `
      <table class="header-table">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address}</div>
            <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber} · Tel: ${company.phone}</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">TOUR VOUCHER</div>
            <div class="doc-meta"><b>#${booking.bookingNumber}</b></div>
            <div class="doc-meta">Status: <span class="highlight-badge">${booking.status.toUpperCase()}</span></div>
          </td>
        </tr>
      </table>

      <div class="meta-box">
        <table style="width: 100%;">
          <tr>
            <td style="width: 50%; vertical-align: top;">
              <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Lead Traveler:</div>
              <div style="font-size: 13px; font-weight: bold; color: #0f172a; margin-top: 2px;">${booking.customerName} ${booking.nationality ? `(${booking.nationality})` : ''}</div>
              <div style="font-size: 11px; color: #475569;">${booking.customerEmail || ''} · ${booking.customerPhone || ''}</div>
              <div style="font-size: 11px; color: #475569;">Passport: ${booking.passportNumber || 'N/A'}</div>
            </td>
            <td style="width: 50%; vertical-align: top; text-align: right;">
              <div style="font-size: 11px; color: #475569;"><b>Travel Dates:</b> ${booking.startDate} to ${booking.endDate}</div>
              <div style="font-size: 11px; color: #475569; margin-top: 2px;"><b>Passengers:</b> ${booking.totalPax} Pax (${booking.numberOfAdults} Adults, ${booking.numberOfChildren || 0} Children)</div>
              <div style="font-size: 11px; color: #059669; font-weight: bold; margin-top: 2px;">${booking.tourPackageName || 'Custom Tour'}</div>
            </td>
          </tr>
        </table>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>Service / Tour Component</th>
            <th>Confirmed Arrangements</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Dedicated Chauffeur & Fleet</b></td>
            <td>${booking.assignedDriver || 'Assigned on arrival'} · ${booking.assignedVehicle || 'Luxury A/C'}</td>
          </tr>
          <tr>
            <td><b>Assigned Tour Guide</b></td>
            <td>${booking.assignedGuide || 'Chauffeur Tourist Guide'}</td>
          </tr>
          <tr>
            <td><b>Hotel Accommodations</b></td>
            <td>${booking.hotelItinerary || 'Confirmed as per itinerary'}</td>
          </tr>
          ${booking.specialRequests ? `
          <tr>
            <td><b>Special Requests / Notes</b></td>
            <td>${booking.specialRequests}</td>
          </tr>
          ` : ''}
        </tbody>
      </table>

      <table class="totals-area">
        <tr>
          <td>Total Agreed Tour Price:</td>
          <td style="text-align: right;"><b>${formatMoneyWithCurrency(booking.totalAmount, booking.currency)}</b></td>
        </tr>
        <tr>
          <td>Advance Deposit Paid:</td>
          <td style="text-align: right; color: #059669;">${formatMoneyWithCurrency(booking.depositPaid, booking.currency)}</td>
        </tr>
        <tr class="grand-total-row">
          <td>Balance Due on Arrival:</td>
          <td style="text-align: right;">${formatMoneyWithCurrency(balanceDue, booking.currency)}</td>
        </tr>
      </table>

      <div class="footer-note">
        Hansana Tours and Travels Pvt Ltd · Authorized Tourism & Inbound Tour Operator · 24/7 Guest Care: ${company.phone || '+94 11 234 5678'}
      </div>
    `;

    printHtmlDocument(`Tour Voucher - ${booking.bookingNumber}`, htmlContent);
  };

  const handleDownloadVoucher = (booking: TourBooking) => {
    exportTourVoucherPdf(booking, company);
  };

  const handleCreatePackageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPackage.title) return;

    addTourPackage({
      ...newPackage,
      highlights: newPackage.highlights ? newPackage.highlights.split(',').map(s => s.trim()).filter(Boolean) : [],
      includedServices: newPackage.includedServices ? newPackage.includedServices.split(',').map(s => s.trim()).filter(Boolean) : [],
    });

    setIsNewPackageOpen(false);
    setNewPackage({
      code: `HTT-PKG-${Date.now().toString().slice(-4)}`,
      title: '',
      duration: '',
      description: '',
      highlights: '',
      recommendedVehicle: '',
      basePriceUSD: 0,
      basePriceLKR: 0,
      itinerarySummary: '',
      includedServices: '',
    });
    showToast(`Tour package "${newPackage.title}" created successfully!`);
  };

  const handleUpdatePackageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPackage) return;

    updateTourPackage(editingPackage.id, {
      ...editingPackage,
      highlights: Array.isArray(editingPackage.highlights) 
        ? editingPackage.highlights 
        : String(editingPackage.highlights).split(',').map(s => s.trim()).filter(Boolean),
      includedServices: Array.isArray(editingPackage.includedServices)
        ? editingPackage.includedServices
        : String(editingPackage.includedServices).split(',').map(s => s.trim()).filter(Boolean),
    });

    setEditingPackage(null);
    showToast(`Tour package "${editingPackage.title}" updated!`);
  };

  const handleCreateVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehicle.model || !newVehicle.plateNumber) return;

    addTourVehicle(newVehicle);
    setIsNewVehicleOpen(false);
    setNewVehicle({
      model: '',
      plateNumber: '',
      category: 'Luxury Van',
      capacityPax: 4,
      assignedDriverName: '',
      status: 'Available',
    });
    showToast(`Vehicle ${newVehicle.plateNumber} added to fleet!`);
  };

  const handleUpdateVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;
    updateTourVehicle(editingVehicle.id, editingVehicle);
    setEditingVehicle(null);
    showToast(`Vehicle ${editingVehicle.plateNumber} updated!`);
  };

  const handleCreateGuideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuide.name) return;

    addTourGuide({
      ...newGuide,
      languages: newGuide.languages.split(',').map(s => s.trim()).filter(Boolean),
    });
    setIsNewGuideOpen(false);
    setNewGuide({
      name: '',
      contact: '',
      languages: 'English',
      licenseNumber: '',
      status: 'Available',
    });
    showToast(`Tour guide "${newGuide.name}" added to roster!`);
  };

  const handleUpdateGuideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuide) return;
    updateTourGuide(editingGuide.id, {
      ...editingGuide,
      languages: Array.isArray(editingGuide.languages)
        ? editingGuide.languages
        : String(editingGuide.languages).split(',').map(s => s.trim()).filter(Boolean)
    });
    setEditingGuide(null);
    showToast(`Tour guide "${editingGuide.name}" updated!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Success Notification Toast */}
      {successToast && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-fade-in border border-emerald-400">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span className="font-semibold text-sm">{successToast}</span>
        </div>
      )}

      {/* Error Notification Toast */}
      {errorToast && (
        <div className="fixed top-20 right-8 z-50 bg-red-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-fade-in border border-red-400">
          <AlertCircle className="w-5 h-5 text-red-100" />
          <span className="font-semibold text-sm">{errorToast}</span>
        </div>
      )}

      {/* Tourism Header Banner */}
      <div className="bg-white rounded-2xl p-6 relative overflow-hidden border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-600" />
                Tourism & Travel Operations
              </span>
              <span className="text-xs text-slate-500 font-medium">Hansana Tours and Travels Pvt Ltd</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Tour Operations, Fleet, Guides & Supplier Payables
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Zero demo data active. Build custom tour packages, construct multi-day itineraries, track chauffeur fleets, manage tour guides, and settle hotel & guide payables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsNewBookingOpen(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              New Tour Booking
            </button>
            <button
              onClick={() => setIsNewPackageOpen(true)}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Compass className="w-4 h-4" />
              Add Tour Package
            </button>
          </div>
        </div>

        {/* Tourism KPI Bar */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6 pt-6 border-t border-slate-200/60">
          <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="w-4 h-4 text-emerald-600" />
              <span>Tourists & Travelers</span>
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1 font-mono-numbers">
              {totalTouristsCount} <span className="text-xs text-slate-400 font-normal">Pax</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">{tourBookings.length} total bookings</div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building className="w-4 h-4 text-amber-600" />
              <span>Waiting Hotel Payments</span>
            </div>
            <div className="text-xl font-bold text-amber-700 mt-1 font-mono-numbers">
              {formatMoney(waitingHotelPaymentsTotal)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Hotel payables due</div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <UserCheck className="w-4 h-4 text-blue-600" />
              <span>Waiting Guide Payments</span>
            </div>
            <div className="text-xl font-bold text-blue-700 mt-1 font-mono-numbers">
              {formatMoney(waitingGuidePaymentsTotal)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Guide fees due</div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Utensils className="w-4 h-4 text-purple-600" />
              <span>Food & Meals Total</span>
            </div>
            <div className="text-xl font-bold text-purple-700 mt-1 font-mono-numbers">
              {formatMoney(totalFoodExpensesSum)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Catering & restaurants</div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Total Booked Sales</span>
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1 font-mono-numbers">
              {formatMoney(totalBookedRevenue)}
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">
              Deposits: {formatMoney(totalDepositCollected)}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 overflow-x-auto pb-1">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveSubTab('bookings')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'bookings'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Tour Bookings ({tourBookings.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('itinerary')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'itinerary'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Itinerary Builder & Pricing</span>
          </button>

          <button
            onClick={() => setActiveSubTab('guide_payments')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'guide_payments'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Guides Payments & Waiting ({guidePaymentsList.filter(g => g.status === 'Waiting Payment').length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('hotel_payments')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'hotel_payments'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Hotel Payments & Waiting ({hotelPaymentsList.filter(h => h.status === 'Waiting Payment').length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('food_payments')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'food_payments'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Food & Meals ({foodPaymentsList.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('packages')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'packages'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Tour Packages ({tourPackages.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('fleet')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'fleet'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Chauffeur Fleet ({tourVehicles.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('guides')}
            className={`pb-3 text-xs font-bold flex items-center gap-2 transition-all relative whitespace-nowrap ${
              activeSubTab === 'guides'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Tour Guides ({tourGuides.length})</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: TOUR BOOKINGS */}
      {activeSubTab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by tourist name, booking #, country or package..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto">
              {['all', 'confirmed', 'in-progress', 'completed', 'inquiry', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <Compass className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Tour Bookings Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No tour reservations found. Click below to create your first tour reservation.
              </p>
              <button
                onClick={() => setIsNewBookingOpen(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
              >
                + Create Tour Booking
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => (
                <div 
                  key={b.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                        {b.bookingNumber}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' :
                        b.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                        b.status === 'completed' ? 'bg-purple-100 text-purple-800' :
                        b.status === 'inquiry' ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {b.status}
                      </span>
                      {b.invoiceId && (
                        <span className="text-[11px] font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded border border-green-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Invoiced
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        {b.customerName}
                        {b.nationality && <span className="text-xs font-normal text-slate-500">({b.nationality})</span>}
                      </h4>
                      {b.tourPackageName && (
                        <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                          {b.tourPackageName}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{b.startDate} to {b.endDate}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{b.totalPax} Pax ({b.numberOfAdults} Adults{b.numberOfChildren ? `, ${b.numberOfChildren} Kids` : ''})</span>
                      </div>
                      {b.assignedDriver && (
                        <div className="flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-slate-400" />
                          <span>Chauffeur: {b.assignedDriver}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    <div className="text-left sm:text-right">
                      <div className="text-xs text-slate-400">Total Agreed Price</div>
                      <div className="text-lg font-black text-slate-900 font-mono-numbers">
                        {formatMoneyWithCurrency(b.totalAmount, b.currency)}
                      </div>
                      <div className="text-xs text-slate-500">
                        Deposit: <span className="text-emerald-700 font-semibold">{formatMoneyWithCurrency(b.depositPaid, b.currency)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setVoucherBooking(b)}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
                        title="View Official Tour Voucher"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Voucher
                      </button>

                      <button
                        onClick={() => setEditingBooking(b)}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                        title="Edit Booking"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      {!b.invoiceId ? (
                        <button
                          onClick={() => handleGenerateInvoice(b.id)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Invoice
                        </button>
                      ) : (
                        <span className="px-3 py-2 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200">
                          Invoiced
                        </span>
                      )}

                      <button
                        onClick={() => setPendingDelete({
                          type: 'booking',
                          id: b.id,
                          label: `booking ${b.bookingNumber}`
                        })}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        title="Delete Booking"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: ITINERARY BUILDER & PRICING */}
      {activeSubTab === 'itinerary' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h3 className="text-base font-bold text-slate-900">Advanced Itinerary Builder, Cost Calculator & Invoice Generator</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Construct multi-day tour schedules, configure hotels, drivers, guides & food costs, calculate profit markup, and generate official accounting invoices instantly.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintItinerary}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all shrink-0"
                title="Print or export multi-day tour itinerary and price quotation"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                Print / PDF Itinerary
              </button>

              <button
                onClick={handleGenerateInvoiceFromItinerary}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all shrink-0"
              >
                <FileText className="w-4 h-4" />
                Generate Official Invoice ({formatMoney(calculatedItineraryPrice)})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tour / Package Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. 7-Day Hill Country Odyssey"
                    value={itineraryBuilder.tourName}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, tourName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tourist / Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mr. Arthur Pendelton"
                    value={itineraryBuilder.clientName}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, clientName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={itineraryBuilder.startDate}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={itineraryBuilder.endDate}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Number of Pax</label>
                  <input
                    type="number"
                    min="1"
                    value={itineraryBuilder.pax}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, pax: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hotel Accommodations & Rooms Plan</label>
                <input
                  type="text"
                  placeholder="e.g. Jetwing Blue (2N) + Heritance Kandalama (2N)"
                  value={itineraryBuilder.selectedHotels}
                  onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, selectedHotels: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chauffeur & Fleet Transfer</label>
                  <input
                    type="text"
                    placeholder="e.g. Luxury A/C Van ($80/day)"
                    value={itineraryBuilder.selectedVehicle}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, selectedVehicle: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Licensed Tour Guide</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Lecturer Guide ($50/day)"
                    value={itineraryBuilder.selectedGuide}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, selectedGuide: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tourist Attractions & National Park Safaris</label>
                <input
                  type="text"
                  placeholder="e.g. Sigiriya Rock Fortress, Yala Safari, Kandy Temple"
                  value={itineraryBuilder.attractionsIncluded}
                  onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, attractionsIncluded: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-2 border-b border-slate-200">
                Cost Breakdown & Pricing
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 flex items-center gap-1.5"><Building className="w-3.5 h-3.5 text-amber-600" /> Hotels / Stay Cost ($):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.hotelCost}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, hotelCost: parseFloat(e.target.value) || 0 })}
                    className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold"
                  />
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-600 flex items-center gap-1.5"><Car className="w-3.5 h-3.5 text-indigo-600" /> Transport & Fuel ($):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.transportCost}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, transportCost: parseFloat(e.target.value) || 0 })}
                    className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold"
                  />
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-600 flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5 text-blue-600" /> Guide Fees ($):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.guideCost}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, guideCost: parseFloat(e.target.value) || 0 })}
                    className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold"
                  />
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-600 flex items-center gap-1.5"><Utensils className="w-3.5 h-3.5 text-purple-600" /> Food & Dining ($):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.foodCost}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, foodCost: parseFloat(e.target.value) || 0 })}
                    className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold"
                  />
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="text-slate-600 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-emerald-600" /> Tickets & Parks ($):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.attractionTickets}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, attractionTickets: parseFloat(e.target.value) || 0 })}
                    className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold"
                  />
                </div>

                <div className="flex justify-between items-center font-bold text-slate-800 pt-1">
                  <span>Net Direct Cost:</span>
                  <span className="font-mono">{formatMoney(totalItineraryCost)}</span>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-600 font-semibold">Profit Markup (%):</span>
                  <input
                    type="number"
                    value={itineraryBuilder.markupPercentage}
                    onChange={(e) => setItineraryBuilder({ ...itineraryBuilder, markupPercentage: parseFloat(e.target.value) || 0 })}
                    className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-mono font-bold text-emerald-700"
                  />
                </div>
              </div>

              <div className="bg-emerald-900 text-white rounded-xl p-4 text-center space-y-1 shadow-inner">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Final Calculated Price</div>
                <div className="text-2xl font-black font-mono">{formatMoney(calculatedItineraryPrice)}</div>
                <div className="text-[11px] text-emerald-200">Ready for instant invoice issuance</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GUIDES PAYMENTS & WAITING PAYMENTS */}
      {activeSubTab === 'guide_payments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                Guide Payments & Waiting Payables
              </h3>
              <p className="text-xs text-slate-500">Track and settle fees for licensed tour guides across all tours.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-800">
                Waiting Payments for Guides: {formatMoney(waitingGuidePaymentsTotal)}
              </div>
              <button
                onClick={() => openPayableModal('guide')}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Guide Payable
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            {guidePaymentsList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No guide payments recorded. Click "+ Add Guide Payable" to log guide allowances.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3.5">Payment ID</th>
                    <th className="p-3.5">Guide Name</th>
                    <th className="p-3.5">Tour Reference</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Due Date</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {guidePaymentsList.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-bold text-slate-700">{g.id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{g.guideName}</td>
                      <td className="p-3.5 font-mono text-slate-600">{g.tourRef}</td>
                      <td className="p-3.5 font-bold text-slate-900 font-mono">{formatMoney(g.totalAmount)}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          g.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {g.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500 font-mono">{g.dueDate}</td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {g.status === 'Waiting Payment' ? (
                            <button
                              onClick={() => {
                                setGuidePaymentsList(guidePaymentsList.map(item => item.id === g.id ? { ...item, status: 'Paid' } : item));
                                showToast(`Guide payment ${g.id} marked as Paid!`);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow-2xs"
                            >
                              Mark Paid
                            </button>
                          ) : (
                            <span className="text-emerald-700 font-bold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Paid
                            </span>
                          )}
                          <button
                            onClick={() => {
                              setGuidePaymentsList(guidePaymentsList.filter(item => item.id !== g.id));
                              showToast('Guide payment removed.');
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: HOTEL PAYMENTS & WAITING PAYMENTS */}
      {activeSubTab === 'hotel_payments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-amber-600" />
                Hotel Payments & Waiting Payables
              </h3>
              <p className="text-xs text-slate-500">Manage hotel room reservations, payables, and accommodation settlements.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-800">
                Waiting Payments for Hotel: {formatMoney(waitingHotelPaymentsTotal)}
              </div>
              <button
                onClick={() => openPayableModal('hotel')}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Hotel Payable
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            {hotelPaymentsList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No hotel payments recorded. Click "+ Add Hotel Payable" to record hotel bookings.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3.5">Payment ID</th>
                    <th className="p-3.5">Hotel Partner</th>
                    <th className="p-3.5">Tour Reference</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Due Date</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hotelPaymentsList.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-bold text-slate-700">{h.id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{h.hotelName}</td>
                      <td className="p-3.5 font-mono text-slate-600">{h.tourRef}</td>
                      <td className="p-3.5 font-bold text-slate-900 font-mono">{formatMoney(h.totalAmount)}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          h.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {h.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500 font-mono">{h.dueDate}</td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {h.status === 'Waiting Payment' ? (
                            <button
                              onClick={() => {
                                setHotelPaymentsList(hotelPaymentsList.map(item => item.id === h.id ? { ...item, status: 'Paid' } : item));
                                showToast(`Hotel payment ${h.id} marked as Paid!`);
                              }}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold shadow-2xs"
                            >
                              Mark Paid
                            </button>
                          ) : (
                            <span className="text-emerald-700 font-bold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Paid
                            </span>
                          )}
                          <button
                            onClick={() => {
                              setHotelPaymentsList(hotelPaymentsList.filter(item => item.id !== h.id));
                              showToast('Hotel payment removed.');
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: FOOD & MEALS PAYMENTS */}
      {activeSubTab === 'food_payments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Utensils className="w-4 h-4 text-purple-600" />
                Food, Restaurants & Catering Payments
              </h3>
              <p className="text-xs text-slate-500">Track restaurant bills, catering, and tourist meal expenses.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg text-xs font-bold text-purple-800">
                Total Food Expenses: {formatMoney(totalFoodExpensesSum)}
              </div>
              <button
                onClick={() => openPayableModal('food')}
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Log Meal Expense
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            {foodPaymentsList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No food or meal expenses recorded. Click "+ Log Meal Expense" to record restaurant dining.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Restaurant / Vendor</th>
                    <th className="p-3.5">Tour Ref</th>
                    <th className="p-3.5">Meal Type</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {foodPaymentsList.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-bold text-slate-700">{f.id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{f.restaurantName}</td>
                      <td className="p-3.5 font-mono text-slate-600">{f.tourRef}</td>
                      <td className="p-3.5 text-slate-600">{f.mealType}</td>
                      <td className="p-3.5 font-bold text-slate-900 font-mono">{formatMoney(f.totalAmount)}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          f.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {f.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500 font-mono">{f.date}</td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setFoodPaymentsList(foodPaymentsList.map(item => item.id === f.id ? { ...item, status: item.status === 'Paid' ? 'Pending' : 'Paid' } : item));
                              showToast('Toggled meal payment status.');
                            }}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                          >
                            Toggle Status
                          </button>
                          <button
                            onClick={() => {
                              setFoodPaymentsList(foodPaymentsList.filter(item => item.id !== f.id));
                              showToast('Food expense removed.');
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 6: PACKAGES */}
      {activeSubTab === 'packages' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Tour Packages Catalog ({tourPackages.length})</h3>
              <p className="text-xs text-slate-500">Create, edit, and manage custom tour packages and prices.</p>
            </div>
            <button
              onClick={() => setIsNewPackageOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Package
            </button>
          </div>

          {tourPackages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <Compass className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">No Tour Packages in Catalog</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                All demo packages have been removed. Click below to add your first real tour package.
              </p>
              <button
                onClick={() => setIsNewPackageOpen(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
              >
                + Add Tour Package
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tourPackages.map((pkg) => (
                <div key={pkg.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {pkg.code}
                    </span>
                    <span className="text-xs font-bold text-emerald-700">
                      {pkg.duration}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{pkg.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{pkg.description || 'No description provided.'}</p>
                  
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Base Price</div>
                      <div className="text-base font-black text-slate-900 font-mono">${pkg.basePriceUSD}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setEditingPackage(pkg)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Edit Package"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPendingDelete({
                          type: 'package',
                          id: pkg.id,
                          label: `package "${pkg.title}"`
                        })}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Package"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleGenerateAiItinerary(pkg)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs"
                        title="Generate Professional AI Itinerary Summary & Client PDF"
                      >
                        <Sparkles className="w-3 h-3 text-emerald-200" /> AI Itinerary
                      </button>
                      <button
                        onClick={() => {
                          setItineraryBuilder({
                            ...itineraryBuilder,
                            tourName: pkg.title,
                            hotelCost: Math.round(pkg.basePriceUSD * 0.45),
                            transportCost: Math.round(pkg.basePriceUSD * 0.25),
                            guideCost: Math.round(pkg.basePriceUSD * 0.15),
                            foodCost: Math.round(pkg.basePriceUSD * 0.10),
                            attractionTickets: Math.round(pkg.basePriceUSD * 0.05)
                          });
                          setActiveSubTab('itinerary');
                          showToast(`Loaded "${pkg.title}" into Itinerary Builder!`);
                        }}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        Use <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 7: FLEET */}
      {activeSubTab === 'fleet' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Chauffeur & Fleet Management ({tourVehicles.length})</h3>
              <p className="text-xs text-slate-500">Register and manage tourist vans, SUVs, buses, and assigned drivers.</p>
            </div>
            <button
              onClick={() => setIsNewVehicleOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Vehicle
            </button>
          </div>

          {tourVehicles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <Car className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">No Vehicles in Fleet</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No fleet vehicles registered. Click below to add your first tourist vehicle.
              </p>
              <button
                onClick={() => setIsNewVehicleOpen(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
              >
                + Add Vehicle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tourVehicles.map((v) => (
                <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded">
                      {v.plateNumber}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 capitalize">{v.status}</span>
                      <button
                        onClick={() => setEditingVehicle(v)}
                        className="p-1 text-slate-400 hover:text-emerald-600 rounded"
                        title="Edit Vehicle"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setPendingDelete({
                          type: 'vehicle',
                          id: v.id,
                          label: `vehicle ${v.plateNumber}`
                        })}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        title="Delete Vehicle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{v.model}</h4>
                  <div className="text-xs text-slate-500 space-y-0.5">
                    <div><strong>Chauffeur:</strong> {v.assignedDriverName || 'Unassigned'}</div>
                    <div><strong>Capacity:</strong> {v.capacityPax} Passengers</div>
                    <div><strong>Category:</strong> {v.category}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 8: GUIDES */}
      {activeSubTab === 'guides' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Licensed Tour Guides ({tourGuides.length})</h3>
              <p className="text-xs text-slate-500">Manage registered tourist guides, spoken languages, and licenses.</p>
            </div>
            <button
              onClick={() => setIsNewGuideOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Tour Guide
            </button>
          </div>

          {tourGuides.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <UserCheck className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">No Tour Guides Registered</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No guides on roster. Click below to add licensed guides with languages and contact info.
              </p>
              <button
                onClick={() => setIsNewGuideOpen(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
              >
                + Add Tour Guide
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tourGuides.map((g) => (
                <div key={g.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                      {g.licenseNumber || 'Licensed'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700">{g.status}</span>
                      <button
                        onClick={() => setEditingGuide(g)}
                        className="p-1 text-slate-400 hover:text-emerald-600 rounded"
                        title="Edit Guide"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setPendingDelete({
                          type: 'guide',
                          id: g.id,
                          label: `guide "${g.name}"`
                        })}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        title="Delete Guide"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{g.name}</h4>
                  <div className="text-xs text-slate-500 space-y-0.5">
                    <div><strong>Contact:</strong> {g.contact || 'N/A'}</div>
                    <div><strong>Languages:</strong> {Array.isArray(g.languages) ? g.languages.join(', ') : g.languages}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: NEW TOUR BOOKING */}
      {isNewBookingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Create New Tour Booking</h3>
              <button onClick={() => setIsNewBookingOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBookingSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tourist / Guest Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={newBooking.customerName}
                    onChange={(e) => setNewBooking({ ...newBooking, customerName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nationality / Country</label>
                  <input
                    type="text"
                    placeholder="e.g. United Kingdom"
                    value={newBooking.nationality}
                    onChange={(e) => setNewBooking({ ...newBooking, nationality: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tour Package</label>
                  <input
                    type="text"
                    placeholder="e.g. Cultural & Safari Tour"
                    value={newBooking.tourPackageName}
                    onChange={(e) => setNewBooking({ ...newBooking, tourPackageName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Tour Guide</label>
                  <input
                    type="text"
                    placeholder="e.g. Guide name"
                    value={newBooking.assignedGuide}
                    onChange={(e) => setNewBooking({ ...newBooking, assignedGuide: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={newBooking.startDate}
                    onChange={(e) => setNewBooking({ ...newBooking, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={newBooking.endDate}
                    onChange={(e) => setNewBooking({ ...newBooking, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Adults</label>
                  <input
                    type="number"
                    min="1"
                    value={newBooking.numberOfAdults}
                    onChange={(e) => setNewBooking({ ...newBooking, numberOfAdults: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Children</label>
                  <input
                    type="number"
                    min="0"
                    value={newBooking.numberOfChildren}
                    onChange={(e) => setNewBooking({ ...newBooking, numberOfChildren: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Agreed Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newBooking.totalAmount}
                    onChange={(e) => setNewBooking({ ...newBooking, totalAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deposit Paid ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newBooking.depositPaid}
                    onChange={(e) => setNewBooking({ ...newBooking, depositPaid: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hotels & Accommodation Plan</label>
                <input
                  type="text"
                  placeholder="e.g. 4-Star Beach Resort"
                  value={newBooking.hotelItinerary}
                  onChange={(e) => setNewBooking({ ...newBooking, hotelItinerary: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewBookingOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                >
                  Confirm & Save Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT TOUR BOOKING */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Edit Tour Booking #{editingBooking.bookingNumber}</h3>
              <button onClick={() => setEditingBooking(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateBookingSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tourist / Guest Full Name</label>
                  <input
                    type="text"
                    required
                    value={editingBooking.customerName}
                    onChange={(e) => setEditingBooking({ ...editingBooking, customerName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nationality</label>
                  <input
                    type="text"
                    value={editingBooking.nationality}
                    onChange={(e) => setEditingBooking({ ...editingBooking, nationality: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tour Package Name</label>
                  <input
                    type="text"
                    value={editingBooking.tourPackageName}
                    onChange={(e) => setEditingBooking({ ...editingBooking, tourPackageName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Guide</label>
                  <input
                    type="text"
                    value={editingBooking.assignedGuide || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, assignedGuide: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Agreed Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingBooking.totalAmount}
                    onChange={(e) => setEditingBooking({ ...editingBooking, totalAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deposit Paid ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingBooking.depositPaid}
                    onChange={(e) => setEditingBooking({ ...editingBooking, depositPaid: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD TOUR PACKAGE */}
      {isNewPackageOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Add Signature Tour Package</h3>
              <button onClick={() => setIsNewPackageOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePackageSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Package Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 5-Day Wildlife Safari & Southern Beaches"
                  value={newPackage.title}
                  onChange={(e) => setNewPackage({ ...newPackage, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 5 Days / 4 Nights"
                    value={newPackage.duration}
                    onChange={(e) => setNewPackage({ ...newPackage, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (USD) *</label>
                  <input
                    type="number"
                    required
                    value={newPackage.basePriceUSD}
                    onChange={(e) => setNewPackage({ ...newPackage, basePriceUSD: parseFloat(e.target.value) || 0, basePriceLKR: Math.round((parseFloat(e.target.value) || 0) * 305.5) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Package overview and highlights..."
                  value={newPackage.description}
                  onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewPackageOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Tour Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT TOUR PACKAGE */}
      {editingPackage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Edit Tour Package</h3>
              <button onClick={() => setEditingPackage(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePackageSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Package Title *</label>
                <input
                  type="text"
                  required
                  value={editingPackage.title}
                  onChange={(e) => setEditingPackage({ ...editingPackage, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                  <input
                    type="text"
                    value={editingPackage.duration}
                    onChange={(e) => setEditingPackage({ ...editingPackage, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (USD)</label>
                  <input
                    type="number"
                    value={editingPackage.basePriceUSD}
                    onChange={(e) => setEditingPackage({ ...editingPackage, basePriceUSD: parseFloat(e.target.value) || 0, basePriceLKR: Math.round((parseFloat(e.target.value) || 0) * 305.5) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingPackage.description}
                  onChange={(e) => setEditingPackage({ ...editingPackage, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPackage(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD VEHICLE */}
      {isNewVehicleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Add Vehicle to Fleet</h3>
              <button onClick={() => setIsNewVehicleOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVehicleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Model *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Toyota HiAce KDH Super GL"
                  value={newVehicle.model}
                  onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plate Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WP-CAB-4821"
                    value={newVehicle.plateNumber}
                    onChange={(e) => setNewVehicle({ ...newVehicle, plateNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity (Pax)</label>
                  <input
                    type="number"
                    min="1"
                    value={newVehicle.capacityPax}
                    onChange={(e) => setNewVehicle({ ...newVehicle, capacityPax: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Chauffeur / Driver</label>
                <input
                  type="text"
                  placeholder="e.g. Roshan Silva"
                  value={newVehicle.assignedDriverName}
                  onChange={(e) => setNewVehicle({ ...newVehicle, assignedDriverName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewVehicleOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT VEHICLE */}
      {editingVehicle && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Edit Vehicle</h3>
              <button onClick={() => setEditingVehicle(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateVehicleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Model</label>
                <input
                  type="text"
                  required
                  value={editingVehicle.model}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, model: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plate Number</label>
                  <input
                    type="text"
                    required
                    value={editingVehicle.plateNumber}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, plateNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity (Pax)</label>
                  <input
                    type="number"
                    min="1"
                    value={editingVehicle.capacityPax}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, capacityPax: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Driver</label>
                <input
                  type="text"
                  value={editingVehicle.assignedDriverName}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, assignedDriverName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingVehicle(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD GUIDE */}
      {isNewGuideOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Add Tour Guide</h3>
              <button onClick={() => setIsNewGuideOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGuideSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Guide Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saman Kumara"
                  value={newGuide.name}
                  onChange={(e) => setNewGuide({ ...newGuide, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+94 77 123 4567"
                    value={newGuide.contact}
                    onChange={(e) => setNewGuide({ ...newGuide, contact: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">License Number</label>
                  <input
                    type="text"
                    placeholder="SLTDA/NTGL/4891"
                    value={newGuide.licenseNumber}
                    onChange={(e) => setNewGuide({ ...newGuide, licenseNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Languages (comma-separated)</label>
                <input
                  type="text"
                  placeholder="English, French, German"
                  value={newGuide.languages}
                  onChange={(e) => setNewGuide({ ...newGuide, languages: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewGuideOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Guide
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT GUIDE */}
      {editingGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Edit Tour Guide</h3>
              <button onClick={() => setEditingGuide(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateGuideSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Guide Name</label>
                <input
                  type="text"
                  required
                  value={editingGuide.name}
                  onChange={(e) => setEditingGuide({ ...editingGuide, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editingGuide.contact}
                    onChange={(e) => setEditingGuide({ ...editingGuide, contact: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">License Number</label>
                  <input
                    type="text"
                    value={editingGuide.licenseNumber}
                    onChange={(e) => setEditingGuide({ ...editingGuide, licenseNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Languages (comma-separated)</label>
                <input
                  type="text"
                  value={Array.isArray(editingGuide.languages) ? editingGuide.languages.join(', ') : editingGuide.languages}
                  onChange={(e) => setEditingGuide({ ...editingGuide, languages: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGuide(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TOUR VOUCHER & ITINERARY (PRINTABLE) */}
      {voucherBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                  HTT
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Official Tour Voucher</h3>
                  <p className="text-xs text-slate-500">Hansana Tours and Travels Pvt Ltd</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadVoucher(voucherBooking)}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 hover:bg-emerald-700 shadow-2xs transition-colors"
                  title="Download Official Voucher as PDF"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button
                  onClick={() => handlePrintVoucher(voucherBooking)}
                  className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 hover:bg-slate-800 transition-colors"
                  title="Print Official Tour Voucher"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Voucher
                </button>
                <button
                  onClick={() => setVoucherBooking(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Booking Reference</div>
                  <div className="text-sm font-bold text-slate-900 font-mono">{voucherBooking.bookingNumber}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Status</div>
                  <div className="text-sm font-bold text-emerald-700 uppercase">{voucherBooking.status}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Lead Traveler</div>
                  <div className="text-sm font-bold text-slate-900">{voucherBooking.customerName} {voucherBooking.nationality ? `(${voucherBooking.nationality})` : ''}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Travel Dates</div>
                  <div className="text-sm font-bold text-slate-900">{voucherBooking.startDate} to {voucherBooking.endDate}</div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-bold text-sm text-slate-900">{voucherBooking.tourPackageName || 'Custom Tour'}</div>
                <div><strong>Total Passengers:</strong> {voucherBooking.totalPax} Pax ({voucherBooking.numberOfAdults} Adults{voucherBooking.numberOfChildren ? `, ${voucherBooking.numberOfChildren} Children` : ''})</div>
                <div><strong>Dedicated Chauffeur & Vehicle:</strong> {voucherBooking.assignedDriver || 'Assigned on arrival'} · {voucherBooking.assignedVehicle || 'Luxury A/C'}</div>
                <div><strong>Assigned Tour Guide:</strong> {voucherBooking.assignedGuide || 'Chauffeur Guide'}</div>
                <div><strong>Accommodations:</strong> {voucherBooking.hotelItinerary || 'As agreed'}</div>
                {voucherBooking.specialRequests && (
                  <div><strong>Special Notes:</strong> {voucherBooking.specialRequests}</div>
                )}
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <div className="text-[11px] font-bold uppercase text-emerald-900">Total Tour Amount</div>
                  <div className="text-lg font-black text-emerald-950 font-mono">
                    {formatMoneyWithCurrency(voucherBooking.totalAmount, voucherBooking.currency)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-bold uppercase text-emerald-900">Advance Deposit Paid</div>
                  <div className="text-base font-bold text-emerald-700 font-mono">
                    {formatMoneyWithCurrency(voucherBooking.depositPaid, voucherBooking.currency)}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 text-center pt-2">
                Hansana Tours and Travels Pvt Ltd · Authorized Tourism & Inbound Tour Operator
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Itinerary Summary Modal */}
      {isAiItineraryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold">AI Professional Client Itinerary Summary</h3>
              </div>
              <button
                onClick={() => setIsAiItineraryModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {generatingAiItinerary ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <div className="text-sm font-bold text-slate-800">Gemini 3.8 Flash is crafting your professional tour itinerary...</div>
                  <p className="text-slate-500 text-xs">Structuring day-by-day activities, luxury hotel assignments, and gourmet dining highlights.</p>
                </div>
              ) : aiItineraryResult ? (
                <div className="space-y-6">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">{aiItineraryResult.destination} · {aiItineraryResult.durationDays} Days Tour</span>
                      <span className="text-xs font-mono font-bold bg-emerald-600 text-white px-2 py-0.5 rounded">AI Crafted</span>
                    </div>
                    <h2 className="text-lg font-black text-slate-900">{aiItineraryResult.title}</h2>
                    <p className="text-slate-600 leading-relaxed">{aiItineraryResult.overview}</p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Day-by-Day Itinerary Program</h4>
                    <div className="space-y-3">
                      {aiItineraryResult.dayByDay?.map((day: any) => (
                        <div key={day.dayNumber} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="font-bold text-emerald-700 text-sm">Day {day.dayNumber}: {day.title}</span>
                            <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">{day.accommodation}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-600 text-[11px]">
                            <div><strong className="text-slate-900">Morning:</strong> {day.morning}</div>
                            <div><strong className="text-slate-900">Afternoon:</strong> {day.afternoon}</div>
                            <div><strong className="text-slate-900">Evening:</strong> {day.evening}</div>
                          </div>
                          <div className="text-[11px] text-emerald-900 font-medium pt-1 border-t border-slate-50">
                            Meals Included: {day.meals}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs uppercase">Tour Inclusions</h5>
                      <ul className="space-y-1 text-slate-600 list-disc list-inside">
                        {aiItineraryResult.inclusions?.map((inc: string, idx: number) => (
                          <li key={idx}>{inc}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs uppercase">Practical Travel Tips</h5>
                      <p className="text-slate-600 leading-relaxed">{aiItineraryResult.practicalTips}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
              <button
                onClick={() => setIsAiItineraryModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
              {aiItineraryResult && (
                <button
                  onClick={() => exportAiItineraryPdf(aiItineraryResult, company)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-4 h-4" /> Download Client PDF
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Confirm Deletion</h3>
              <button onClick={() => setPendingDelete(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong>{pendingDelete.label}</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD PAYABLE / EXPENSE */}
      {payableModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {payableModal === 'guide'
                  ? 'Add Guide Payable'
                  : payableModal === 'hotel'
                  ? 'Add Hotel Payable'
                  : 'Log Restaurant / Meal Expense'}
              </h3>
              <button onClick={() => setPayableModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePayableSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {payableModal === 'guide'
                    ? 'Guide Name *'
                    : payableModal === 'hotel'
                    ? 'Hotel Partner Name *'
                    : 'Restaurant / Caterer Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={payableForm.name}
                  onChange={(e) => setPayableForm({ ...payableForm, name: e.target.value })}
                  placeholder={payableModal === 'hotel' ? 'e.g. Cinnamon Grand' : payableModal === 'food' ? 'e.g. Spice Garden' : 'e.g. Kamal Perera'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (USD) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={payableForm.amount}
                    onChange={(e) => setPayableForm({ ...payableForm, amount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tour Reference</label>
                  <input
                    type="text"
                    value={payableForm.tourRef}
                    onChange={(e) => setPayableForm({ ...payableForm, tourRef: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayableModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
