'use client';

import { Users, Banknote, Clock, MessagesSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Dashboard() {
  const stats = [
    { name: 'Total Students', value: '142', icon: Users, change: '+12%', color: 'text-blue-500' },
    { name: 'Pending Dues', value: '₹14,500', icon: Banknote, change: '-5%', color: 'text-amber-500' },
    { name: 'Reminders Sent Today', value: '24', icon: Clock, change: '+2', color: 'text-emerald-500' },
    { name: 'Active Support', value: '3', icon: MessagesSquare, change: '0', color: 'text-purple-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-100">Dashboard</h1>
        <p className="text-slate-400 mt-1">Overview of library operations and financials.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.name} className="bg-slate-900 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">
                {stat.name}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-100">{stat.value}</div>
              <p className="text-xs text-slate-500 mt-1">
                <span className={stat.change.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}>
                  {stat.change}
                </span>
                {' '}from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-100">Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center border-t border-slate-800/50">
            <p className="text-slate-500">Chart rendering here...</p>
          </CardContent>
        </Card>
        
        <Card className="col-span-3 bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-100">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center border-t border-slate-800/50">
             <p className="text-slate-500">Activity list here...</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
