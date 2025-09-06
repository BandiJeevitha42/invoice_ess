import React, { useState, useRef } from 'react';
import { Calendar, Download, Plus, Trash2, Building2, User, FileText, Calculator,  AlertCircle } from 'lucide-react';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { format } from 'date-fns';
import logo from '../assets/logo.png';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface InvoiceData {
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  clientName: string;
  clientAddress: string;
  clientEmail: string;
  clientGSTIN: string;
  clientPAN: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  gstRate: number;
  tdsRate: number;
  advanceAmount: number;
  notes: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
  printLogStatus: string;
}

interface ValidationErrors {
  [key: string]: string;
}

const InvoiceForm: React.FC = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [invoiceData, setInvoiceData] = useState<InvoiceData>({
    companyName: 'ENKONIX SOFTWARE SERVICES PVT LTD',
    companyAddress: '1st Floor, MSR PARK, NOVEL OFFICE, MARATHAHALLI, BENGALORE, KARNATAKA, 560036',
    companyEmail: 'info@enkonix.com',
    companyPhone: '+91 9108191003',
    clientName: '',
    clientAddress: '',
    clientEmail: '',
    clientGSTIN: '',
    clientPAN: '',
    invoiceNumber: `WP/2025/011`,
    invoiceDate: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    items: [
      { id: '1', description: 'WordPress - Slot 1 (15 sites)', quantity: 15, rate: 12000, amount: 180000 },
      { id: '2', description: 'WordPress - Slot 2 (15 sites)', quantity: 15, rate: 12000, amount: 180000 },
      { id: '3', description: 'WordPress - Slot 3 (15 sites)', quantity: 15, rate: 12000, amount: 180000 }
    ],
    gstRate: 18,
    tdsRate: 11.8,
    advanceAmount: 150000,
    notes: 'Please send payment within 30 days of receiving this invoice. There will be 10% interest charge per month on late invoice.',
    bankName: 'HDFC BANK Account',
    accountHolder: 'ENKONIX SOFTWARE SERVICES PVT LTD',
    accountNumber: '50200099397088',
    ifscCode: 'HDFCINBB',
    branch: 'JP Nagar',
    printLogStatus: 'pending'
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Validation functions
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateGSTIN = (gstin: string): boolean => {
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstinRegex.test(gstin);
  };

  const validatePAN = (pan: string): boolean => {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(pan);
  };

  const validatePhone = (phone: string): boolean => {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const validateIFSC = (ifsc: string): boolean => {
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    return ifscRegex.test(ifsc);
  };

  const validateField = (field: string, value: string | number): string => {
    switch (field) {
      case 'companyName':
      case 'clientName':
      case 'accountHolder':
        return !value || value.toString().trim().length < 2 ? 'This field is required and must be at least 2 characters' : '';
      case 'companyAddress':
      case 'clientAddress':
        return !value || value.toString().trim().length < 10 ? 'This field is required and must be at least 10 characters' : '';
      case 'companyEmail':
      case 'clientEmail':
        return !value || !validateEmail(value.toString()) ? 'Please enter a valid email address' : '';
      case 'companyPhone':
        return !value || !validatePhone(value.toString()) ? 'Please enter a valid phone number' : '';
      case 'clientGSTIN':
        return value && !validateGSTIN(value.toString()) ? 'Please enter a valid GSTIN (15 characters)' : '';
      case 'clientPAN':
        return value && !validatePAN(value.toString()) ? 'Please enter a valid PAN (10 characters)' : '';
      case 'invoiceNumber':
        return !value || value.toString().trim().length < 3 ? 'Invoice number is required' : '';
      case 'invoiceDate':
      case 'dueDate':
        return !value ? 'This field is required' : '';
      case 'bankName':
        return !value || value.toString().trim().length < 3 ? 'Bank name is required' : '';
      case 'accountNumber':
        return !value || value.toString().trim().length < 9 ? 'Account number must be at least 9 digits' : '';
      case 'ifscCode':
        return !value || !validateIFSC(value.toString()) ? 'Please enter a valid IFSC code' : '';
      case 'branch':
        return !value || value.toString().trim().length < 2 ? 'Branch name is required' : '';
      case 'gstRate':
      case 'tdsRate':
        return Number(value) < 0 || Number(value) > 100 ? 'Rate must be between 0 and 100' : '';
      case 'advanceAmount':
        return Number(value) < 0 ? 'Advance amount cannot be negative' : '';
      default:
        return '';
    }
  };

  const handleFieldChange = (field: string, value: string | number) => {
    setInvoiceData(prev => ({ ...prev, [field]: value }));
    const error = validateField(field, value);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    
    // Validate all fields
    (Object.keys(invoiceData) as Array<keyof InvoiceData>).forEach((key) => {
      if (key !== 'items' && key !== 'printLogStatus') {
        const value = invoiceData[key] as unknown as string | number;
        const error = validateField(String(key), value);
        if (error) {
          newErrors[String(key)] = error;
        }
      }
    });

    // Validate items
    invoiceData.items.forEach((item, index) => {
      if (!item.description.trim()) {
        newErrors[`item_${index}_description`] = 'Item description is required';
      }
      if (item.quantity <= 0) {
        newErrors[`item_${index}_quantity`] = 'Quantity must be greater than 0';
      }
      if (item.rate <= 0) {
        newErrors[`item_${index}_rate`] = 'Rate must be greater than 0';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      rate: 0,
      amount: 0
    };
    setInvoiceData(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
  };

  const removeItem = (id: string) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === id) {
          const updatedItem = { ...item, [field]: value };
          if (field === 'quantity' || field === 'rate') {
            updatedItem.amount = updatedItem.quantity * updatedItem.rate;
          }
          return updatedItem;
        }
        return item;
      })
    }));

    const idx = invoiceData.items.findIndex(i => i.id === id);
    if (idx !== -1) {
      let key = '', msg = '';
      if (field === 'description') {
        key = `item_${idx}_description`;
        msg = !value || value.toString().trim() === '' ? 'Item description is required' : '';
      } else if (field === 'quantity') {
        key = `item_${idx}_quantity`;
        msg = Number(value) <= 0 ? 'Quantity must be greater than 0' : '';
      } else if (field === 'rate') {
        key = `item_${idx}_rate`;
        msg = Number(value) <= 0 ? 'Rate must be greater than 0' : '';
      }
      if (key) setErrors(prev => ({ ...prev, [key]: msg }));
    }
  };
  

  const handleGeneratePDF = async () => {
    if (!validateForm()) {
      alert('Please fix all validation errors before generating PDF');
      return;
    }

    setIsGenerating(true);
    try {
      await generateInvoicePDF(invoiceData);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const fmtINR = (n: number) =>
    `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))}`;

  const calculateTotals = () => {
    const grossTotal = invoiceData.items.reduce((sum, item) => sum + item.amount, 0);
    const netSubtotal = grossTotal - invoiceData.advanceAmount;
    const gstAmount = (netSubtotal * invoiceData.gstRate) / 100;
    const tdsAmount = (netSubtotal * invoiceData.tdsRate) / 100;
    const totalPayable = netSubtotal + gstAmount - tdsAmount;
    
    return { grossTotal, gstAmount, tdsAmount, netSubtotal, totalPayable };
  };

  const { grossTotal, gstAmount, tdsAmount, netSubtotal, totalPayable } = calculateTotals();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return '⏳';
      case 'approved':
        return '✅';
      case 'completed':
        return '🎉';
      case 'rejected':
        return '❌';
      default:
        return '📄';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <img src={logo} alt="Company Logo" className="h-8 w-8 object-contain" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Invoice Generator</h1>
                  <p className="text-blue-100">Create professional invoices with ease</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <div className="text-sm text-blue-100">Status</div>
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">{getStatusIcon(invoiceData.printLogStatus)}</span>
                    <span className="font-semibold capitalize">{invoiceData.printLogStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-8">
            <form ref={formRef} className="space-y-8">
              {/* Company Information */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <Building2 className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Company Information</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.companyName}
                      onChange={(e) => handleFieldChange('companyName', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.companyName ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter company name"
                    />
                    {errors.companyName && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.companyName}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={invoiceData.companyEmail}
                      onChange={(e) => handleFieldChange('companyEmail', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.companyEmail ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="company@email.com"
                    />
                    {errors.companyEmail && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.companyEmail}
                      </div>
                    )}
                  </div>
                  <div className="group md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={invoiceData.companyAddress}
                      onChange={(e) => handleFieldChange('companyAddress', e.target.value)}
                      rows={3}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.companyAddress ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter complete company address"
                    />
                    {errors.companyAddress && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.companyAddress}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={invoiceData.companyPhone}
                      onChange={(e) => handleFieldChange('companyPhone', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.companyPhone ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="+91 1234567890"
                    />
                    {errors.companyPhone && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.companyPhone}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Client Information */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <User className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Issued To</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Client Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.clientName}
                      onChange={(e) => handleFieldChange('clientName', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.clientName ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter client name"
                    />
                    {errors.clientName && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.clientName}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Client Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={invoiceData.clientEmail}
                      onChange={(e) => handleFieldChange('clientEmail', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.clientEmail ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="client@email.com"
                    />
                    {errors.clientEmail && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.clientEmail}
                      </div>
                    )}
                  </div>
                  <div className="group md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Client Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={invoiceData.clientAddress}
                      onChange={(e) => handleFieldChange('clientAddress', e.target.value)}
                      rows={3}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.clientAddress ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter complete client address"
                    />
                    {errors.clientAddress && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.clientAddress}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">GSTIN</label>
                    <input
                      type="text"
                      value={invoiceData.clientGSTIN}
                      onChange={(e) => handleFieldChange('clientGSTIN', e.target.value.toUpperCase())}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.clientGSTIN ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="22AAAAA0000A1Z5"
                      maxLength={15}
                    />
                    {errors.clientGSTIN && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.clientGSTIN}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">PAN</label>
                    <input
                      type="text"
                      value={invoiceData.clientPAN}
                      onChange={(e) => handleFieldChange('clientPAN', e.target.value.toUpperCase())}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.clientPAN ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="AAAAA0000A"
                      maxLength={10}
                    />
                    {errors.clientPAN && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.clientPAN}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Invoice Details */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <Calendar className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Invoice Details</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Invoice Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.invoiceNumber}
                      onChange={(e) => handleFieldChange('invoiceNumber', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.invoiceNumber ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="WP/2025/011"
                    />
                    {errors.invoiceNumber && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.invoiceNumber}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Invoice Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={invoiceData.invoiceDate}
                      onChange={(e) => handleFieldChange('invoiceDate', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.invoiceDate ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.invoiceDate && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.invoiceDate}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Due Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={invoiceData.dueDate}
                      onChange={(e) => handleFieldChange('dueDate', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.dueDate ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.dueDate && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.dueDate}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Print Log Status</label>
                    <select
                      value={invoiceData.printLogStatus}
                      onChange={(e) => handleFieldChange('printLogStatus', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    >
                      <option value="pending">⏳ Pending</option>
                      <option value="approved">✅ Approved</option>
                      <option value="completed">🎉 Completed</option>
                      <option value="rejected">❌ Rejected</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <Calculator className="h-6 w-6 text-blue-600 mr-3" />
                    <h2 className="text-xl font-semibold text-gray-800">Service Items</h2>
                  </div>
                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Item</span>
                  </button>
                </div>
                <div className="space-y-4">
                  {invoiceData.items.map((item, index) => (
                    <div key={item.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Description <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                              errors[`item_${index}_description`] ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Enter service description"
                          />
                          {errors[`item_${index}_description`] && (
                            <div className="flex items-center mt-2 text-red-600 text-sm">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              {errors[`item_${index}_description`]}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Quantity <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                              errors[`item_${index}_quantity`] ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors[`item_${index}_quantity`] && (
                            <div className="flex items-center mt-2 text-red-600 text-sm">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              {errors[`item_${index}_quantity`]}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Rate (₹) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.rate}
                            onChange={(e) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                              errors[`item_${index}_rate`] ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors[`item_${index}_rate`] && (
                            <div className="flex items-center mt-2 text-red-600 text-sm">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              {errors[`item_${index}_rate`]}
                            </div>
                          )}
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="w-full bg-red-500 text-white px-4 py-3 rounded-lg hover:bg-red-600 transition-all duration-200 flex items-center justify-center space-x-2"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                      <div className="mt-4 text-right">
                        <span className="text-lg font-semibold text-gray-800">
                          Amount: ₹{item.amount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tax and Payment Details */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <Calculator className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Tax & Payment Details</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      GST Rate (%) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={invoiceData.gstRate}
                      onChange={(e) => handleFieldChange('gstRate', parseFloat(e.target.value) || 0)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.gstRate ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.gstRate && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.gstRate}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      TDS Rate (%) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={invoiceData.tdsRate}
                      onChange={(e) => handleFieldChange('tdsRate', parseFloat(e.target.value) || 0)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.tdsRate ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.tdsRate && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.tdsRate}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Advance Amount (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={invoiceData.advanceAmount}
                      onChange={(e) => handleFieldChange('advanceAmount', parseFloat(e.target.value) || 0)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.advanceAmount ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.advanceAmount && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.advanceAmount}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bank Details */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <Building2 className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Bank Details</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.bankName}
                      onChange={(e) => handleFieldChange('bankName', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.bankName ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter bank name"
                    />
                    {errors.bankName && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.bankName}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Holder <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.accountHolder}
                      onChange={(e) => handleFieldChange('accountHolder', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.accountHolder ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter account holder name"
                    />
                    {errors.accountHolder && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.accountHolder}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.accountNumber}
                      onChange={(e) => handleFieldChange('accountNumber', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.accountNumber ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter account number"
                    />
                    {errors.accountNumber && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.accountNumber}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      IFSC Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.ifscCode}
                      onChange={(e) => handleFieldChange('ifscCode', e.target.value.toUpperCase())}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.ifscCode ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="HDFC0001234"
                      maxLength={11}
                    />
                    {errors.ifscCode && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.ifscCode}
                      </div>
                    )}
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Branch <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceData.branch}
                      onChange={(e) => handleFieldChange('branch', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
                        errors.branch ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter branch name"
                    />
                    {errors.branch && (
                      <div className="flex items-center mt-2 text-red-600 text-sm">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {errors.branch}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="mb-8">
                <div className="flex items-center mb-6">
                  <FileText className="h-6 w-6 text-blue-600 mr-3" />
                  <h2 className="text-xl font-semibold text-gray-800">Notes</h2>
                </div>
                <div className="group">
                  <textarea
                    value={invoiceData.notes}
                    onChange={(e) => handleFieldChange('notes', e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter any additional notes or terms..."
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="mb-8">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Invoice Summary</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Gross Total:</span>
                        <span className="font-semibold">{fmtINR(grossTotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Less: Adjustment for advance:</span>
                        <span className="font-semibold">{fmtINR(invoiceData.advanceAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Net Subtotal:</span>
                        <span className="font-semibold">{fmtINR(netSubtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">GST @{invoiceData.gstRate}%:</span>
                        <span className="font-semibold">{fmtINR(gstAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">TDS @{invoiceData.tdsRate}%:</span>
                        <span className="font-semibold">{fmtINR(tdsAmount)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">Total Payable</div>
                        <div className="text-3xl font-bold text-gray-800">{fmtINR(totalPayable)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Generate PDF Button */}
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleGeneratePDF}
                  disabled={isGenerating}
                  className="flex items-center space-x-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="h-5 w-5" />
                  <span>{isGenerating ? 'Generating PDF...' : 'Generate & Download PDF'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceForm;