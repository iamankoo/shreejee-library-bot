'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { CreditCard, CheckCircle2, XCircle, Search, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const fetchPayments = async () => {
  const res = await api.get('/payments/pending');
  return res.data.data;
};

export default function PaymentsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', 'pending'],
    queryFn: fetchPayments
  });

  const approveMutation = useMutation({
    mutationFn: (id) => api.post(`/payments/approve/${id}`),
    onSuccess: () => {
      toast.success('Payment approved successfully');
      queryClient.invalidateQueries(['payments', 'pending']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to approve payment');
    }
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, adminNote }) => api.post(`/payments/reject/${id}`, { adminNote }),
    onSuccess: () => {
      toast.success('Payment rejected');
      queryClient.invalidateQueries(['payments', 'pending']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to reject payment');
    }
  });

  const handleApprove = (id) => {
    if (confirm('Are you sure you want to approve this payment?')) {
      approveMutation.mutate(id);
    }
  };

  const handleReject = (id) => {
    const note = prompt('Reason for rejection:', 'Invalid screenshot or details mismatch');
    if (note !== null) {
      rejectMutation.mutate({ id, adminNote: note });
    }
  };

  const filteredPayments = payments?.filter(p => 
    p.studentId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.transactionReference?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-500" />
            Payment Approval Queue
          </h1>
          <p className="text-slate-400 mt-1">Review and approve pending student fee payments.</p>
        </div>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="border-b border-slate-800/60 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text"
              placeholder="Search by student or transaction ref..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-slate-500">Loading payments...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 uppercase bg-slate-950/50 border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-4 font-medium">Student / Ref</th>
                    <th className="px-6 py-4 font-medium">Amount</th>
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium">Screenshot</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredPayments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-200">{payment.studentId?.name || 'Unknown'}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{payment.transactionReference}</div>
                      </td>
                      <td className="px-6 py-4 font-medium text-amber-400">₹{payment.amount}</td>
                      <td className="px-6 py-4 text-slate-400">
                        {new Date(payment.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <a 
                          href={`http://localhost:5000/uploads/payments/${payment.studentId?.mobile}/${payment.screenshotPath}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 transition-colors text-xs font-medium"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View Image
                        </a>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleReject(payment._id)}
                            disabled={rejectMutation.isPending || approveMutation.isPending}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            title="Reject"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleApprove(payment._id)}
                            disabled={approveMutation.isPending || rejectMutation.isPending}
                            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                            title="Approve"
                          >
                            <CheckCircle2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-slate-500">
                          <CheckCircle2 className="w-12 h-12 text-slate-700 mb-3" />
                          <p className="text-lg font-medium text-slate-300">All Caught Up!</p>
                          <p className="text-sm">There are no pending payments to review.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
